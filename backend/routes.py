import os
import re
import json
import PyPDF2
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import db, User, Domain, Question, Interview, Answer, ResumeAnalysis
import google.generativeai as genai

api = Blueprint('api', __name__)

# Configure Gemini API
genai.configure(api_key=os.getenv("GEMINI_API_KEY", ""))

# Helper to robustly extract and parse JSON from Gemini response
def robust_gemini_json(prompt, fallback_default):
    try:
        # Check if API key is set
        if not os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY") == "YOUR_GEMINI_API_KEY":
            return fallback_default
            
        model = genai.GenerativeModel("gemini-1.5-flash")
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Strip code blocks
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\s*", "", text)
            text = re.sub(r"\s*```$", "", text)
        
        # Try direct parse
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # Fallback to regex find
            match = re.search(r"(\{.*\}|\[.*\])", text, re.DOTALL)
            if match:
                return json.loads(match.group(1))
            raise ValueError("No valid JSON found in response")
    except Exception as e:
        print(f"Error calling Gemini: {e}")
        return fallback_default

# --- AUTH ROUTES ---

@api.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data or not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing fields'}), 400
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'message': 'Email already registered'}), 400
        
    user = User(
        name=data['name'],
        email=data['email'],
        role=data.get('role', 'user') # Support passing admin role during initial setups
    )
    user.set_password(data['password'])
    db.session.add(user)
    db.session.commit()
    
    return jsonify({'message': 'User registered successfully'}), 201


@api.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing fields'}), 400
        
    user = User.query.filter_by(email=data['email']).first()
    if not user or not user.check_password(data['password']):
        return jsonify({'message': 'Invalid credentials'}), 401
        
    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        'token': access_token,
        'user': user.to_dict()
    }), 200


@api.route('/profile', methods=['GET'])
@jwt_required()
def profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({'message': 'User not found'}), 404
        
    # Aggregate statistics
    interviews = Interview.query.filter_by(user_id=user_id).all()
    total_interviews = len(interviews)
    
    avg_score = 0.0
    best_score = 0.0
    if total_interviews > 0:
        avg_score = round(sum(i.score for i in interviews) / total_interviews, 2)
        best_score = round(max(i.score for i in interviews), 2)
        
    # Domain skill progress
    domain_scores = {}
    for i in interviews:
        d_name = i.domain_rel.domain_name if i.domain_rel else "General"
        if d_name not in domain_scores:
            domain_scores[d_name] = []
        domain_scores[d_name].append(i.score)
        
    skill_progress = [
        {'domain': d_name, 'score': round(sum(scores)/len(scores), 2)}
        for d_name, scores in domain_scores.items()
    ]
    
    # Recent history
    recent_history = [
        {
            'id': i.id,
            'domain_name': i.domain_rel.domain_name if i.domain_rel else "General",
            'score': round(i.score, 2),
            'date': i.date.strftime('%Y-%m-%d %H:%M')
        }
        for i in interviews[-5:] # Latest 5
    ]
    recent_history.reverse() # Show newest first

    return jsonify({
        'user': user.to_dict(),
        'stats': {
            'total_interviews': total_interviews,
            'avg_score': avg_score,
            'best_score': best_score,
            'skill_progress': skill_progress,
            'recent_history': recent_history
        }
    }), 200


@api.route('/domains', methods=['GET'])
def get_domains():
    domains = Domain.query.all()
    return jsonify([d.to_dict() for d in domains]), 200


# --- INTERVIEW FLOW ROUTES ---

@api.route('/start-interview', methods=['POST'])
@jwt_required()
def start_interview():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data or not data.get('domain_id') or not data.get('difficulty'):
        return jsonify({'message': 'Missing domain or difficulty'}), 400
        
    domain_id = data['domain_id']
    difficulty = data['difficulty']
    mode = data.get('mode', 'standard')  # 'standard', 'voice', 'dynamic'
    
    domain = Domain.query.get(domain_id)
    if not domain:
        return jsonify({'message': 'Domain not found'}), 404
        
    # Create interview entry
    interview = Interview(user_id=user_id, domain_id=domain_id, score=0.0)
    db.session.add(interview)
    db.session.commit()
    
    # Get questions. Two options:
    # 1. Pull from DB (admin manually added questions)
    db_questions = Question.query.filter_by(domain_id=domain_id, difficulty=difficulty).limit(5).all()
    questions_list = []
    
    # If dynamic follow-up mode is selected, or we don't have enough manual DB questions, let's call Gemini
    if mode == 'dynamic':
        # Generate the first question dynamically
        prompt = f"Generate 1 interview question for a candidate practicing for a '{domain.domain_name}' interview at '{difficulty}' level. Return a JSON object with a 'question' key. Do not include formatting code blocks."
        fallback = {"question": f"Explain the fundamental concepts of {domain.domain_name}."}
        q_json = robust_gemini_json(prompt, fallback)
        q_text = q_json.get("question", fallback["question"])
        
        answer = Answer(interview_id=interview.id, question=q_text, score=0.0)
        db.session.add(answer)
        db.session.commit()
        
        questions_list.append({
            'answer_id': answer.id,
            'question': q_text
        })
    else:
        # standard or voice: we need 5 questions
        if len(db_questions) >= 5:
            # use database questions
            for q in db_questions:
                answer = Answer(interview_id=interview.id, question=q.question, score=0.0)
                db.session.add(answer)
            db.session.commit()
        else:
            # Generate dynamically with Gemini
            prompt = (
                f"Generate exactly 5 interview questions for a '{domain.domain_name}' interview at '{difficulty}' level. "
                "Return a JSON array of strings, for example: [\"question 1\", \"question 2\", ...]. "
                "Do not include any conversational preamble or markdown code blocks."
            )
            fallback = [
                f"What is {domain.domain_name} and what are its main use cases?",
                f"Explain a key challenge you've faced when working with {domain.domain_name}.",
                f"Describe the architectural patterns commonly used in {domain.domain_name}.",
                f"How do you handle security and optimization in {domain.domain_name}?",
                f"What is a recent feature or upgrade in {domain.domain_name} that you found interesting?"
            ]
            raw_questions = robust_gemini_json(prompt, fallback)
            
            # Ensure it is a list of strings
            if not isinstance(raw_questions, list):
                raw_questions = fallback
                
            for q_text in raw_questions[:5]:
                answer = Answer(interview_id=interview.id, question=q_text, score=0.0)
                db.session.add(answer)
            db.session.commit()
            
        # Retrieve all created answers
        answers = Answer.query.filter_by(interview_id=interview.id).all()
        questions_list = [
            {'answer_id': a.id, 'question': a.question}
            for a in answers
        ]
        
    return jsonify({
        'interview_id': interview.id,
        'questions': questions_list,
        'mode': mode
    }), 200


@api.route('/submit-answer', methods=['POST'])
@jwt_required()
def submit_answer():
    data = request.get_json()
    if not data or not data.get('answer_id'):
        return jsonify({'message': 'Missing answer_id'}), 400
        
    answer_id = data['answer_id']
    user_answer = data.get('user_answer', '')
    mode = data.get('mode', 'standard')
    is_last = data.get('is_last', False)
    
    answer = Answer.query.get(answer_id)
    if not answer:
        return jsonify({'message': 'Answer record not found'}), 404
        
    # Evaluate answer using Gemini
    prompt = (
        f"Evaluate the following interview answer.\n"
        f"Question: {answer.question}\n"
        f"Candidate Answer: {user_answer}\n\n"
        "Provide a detailed evaluation in JSON format containing:\n"
        "- \"score\": A float out of 10 representing correctness, completeness, clarity, and communication.\n"
        "- \"strengths\": Key strong points of the answer.\n"
        "- \"weaknesses\": Missing aspects, inaccuracies, or points of confusion.\n"
        "- \"suggested_answer\": A complete model/suggested answer.\n"
        "- \"improvement_tips\": Actionable tips on how to improve this answer.\n\n"
        "Return strictly a JSON object with these keys. Do not wrap in markdown tags."
    )
    
    fallback = {
        "score": 5.0 if user_answer else 0.0,
        "strengths": "Answer submitted." if user_answer else "No answer provided.",
        "weaknesses": "Check technical details." if user_answer else "Answer cannot be empty.",
        "suggested_answer": "Please consult official documentation for details on this topic.",
        "improvement_tips": "Elaborate more on practical scenarios and key definitions."
    }
    
    evaluation = robust_gemini_json(prompt, fallback)
    
    # Save the answer details
    answer.user_answer = user_answer
    answer.ai_feedback = json.dumps(evaluation)
    answer.score = float(evaluation.get("score", 5.0))
    db.session.commit()
    
    response_payload = {
        'evaluation': evaluation,
        'next_question': None
    }
    
    # If dynamic follow-up mode is enabled and it is NOT the last question, generate follow-up question
    if mode == 'dynamic' and not is_last:
        # count how many questions this interview currently has
        interview_id = answer.interview_id
        current_q_count = Answer.query.filter_by(interview_id=interview_id).count()
        
        if current_q_count < 5:
            # Generate follow-up
            followup_prompt = (
                f"Based on the question: '{answer.question}'\n"
                f"and the candidate's answer: '{user_answer}',\n"
                "generate a natural, engaging follow-up interview question that digs deeper or tests a related concept.\n"
                "Return a JSON object containing a 'question' key. Do not write anything else."
            )
            followup_fallback = {"question": "Can you elaborate more on the practical application of your answer?"}
            f_json = robust_gemini_json(followup_prompt, followup_fallback)
            f_text = f_json.get("question", followup_fallback["question"])
            
            # Save the new follow-up question
            new_answer = Answer(interview_id=interview_id, question=f_text, score=0.0)
            db.session.add(new_answer)
            db.session.commit()
            
            response_payload['next_question'] = {
                'answer_id': new_answer.id,
                'question': f_text
            }
            
    return jsonify(response_payload), 200


@api.route('/results/<int:interview_id>', methods=['GET'])
@jwt_required()
def get_results(interview_id):
    user_id = get_jwt_identity()
    interview = Interview.query.filter_by(id=interview_id, user_id=user_id).first()
    if not interview:
        return jsonify({'message': 'Interview not found'}), 404
        
    answers = Answer.query.filter_by(interview_id=interview_id).all()
    
    # Calculate overall average score
    if answers:
        overall_score = sum(a.score for a in answers) / len(answers)
    else:
        overall_score = 0.0
        
    interview.score = round(overall_score, 2)
    db.session.commit()
    
    # Parse feedbacks for JSON delivery
    questions_breakdown = []
    all_strengths = []
    all_weaknesses = []
    all_tips = []
    
    for a in answers:
        fb = {}
        if a.ai_feedback:
            try:
                fb = json.loads(a.ai_feedback)
            except:
                fb = {
                    "score": a.score,
                    "strengths": "Feedback format error.",
                    "weaknesses": "None",
                    "suggested_answer": "None",
                    "improvement_tips": "None"
                }
                
        questions_breakdown.append({
            'id': a.id,
            'question': a.question,
            'user_answer': a.user_answer,
            'score': a.score,
            'feedback': fb
        })
        
        if fb.get('strengths'):
            all_strengths.append(fb['strengths'])
        if fb.get('weaknesses'):
            all_weaknesses.append(fb['weaknesses'])
        if fb.get('improvement_tips'):
            all_tips.append(fb['improvement_tips'])
            
    # Use Gemini to generate a high-level final summary if we have details
    summary_prompt = (
        f"Create a high level performance summary and list of recommended learning topics "
        f"for a candidate who did an interview on domain: {interview.domain_rel.domain_name if interview.domain_rel else 'General'}.\n"
        f"Average Score: {interview.score}/10\n"
        f"Evaluation Summaries:\n"
        f"Strengths: {'; '.join(all_strengths[:5])}\n"
        f"Weaknesses: {'; '.join(all_weaknesses[:5])}\n"
        f"Provide a JSON object containing:\n"
        f"- \"performance_summary\": A concise text block summarizing their readiness.\n"
        f"- \"recommended_topics\": A list of strings of concepts/skills they should study next.\n"
        f"Return strictly a JSON object, no Markdown headers/codeblocks."
    )
    
    summary_fallback = {
        "performance_summary": f"You completed the interview with a score of {interview.score}/10. Keep practicing to build confidence.",
        "recommended_topics": [interview.domain_rel.domain_name if interview.domain_rel else "General Core Concepts"]
    }
    
    summary_data = robust_gemini_json(summary_prompt, summary_fallback)
    
    return jsonify({
        'interview': interview.to_dict(),
        'overall_score': interview.score,
        'questions': questions_breakdown,
        'summary': summary_data.get('performance_summary', summary_fallback['performance_summary']),
        'recommended_topics': summary_data.get('recommended_topics', summary_fallback['recommended_topics'])
    }), 200


@api.route('/history', methods=['GET'])
@jwt_required()
def history():
    user_id = get_jwt_identity()
    interviews = Interview.query.filter_by(user_id=user_id).order_by(Interview.date.desc()).all()
    return jsonify([i.to_dict() for i in interviews]), 200


@api.route('/pep-talk', methods=['POST'])
@jwt_required()
def pep_talk():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({'message': 'User not found'}), 404
        
    data = request.get_json() or {}
    vibe = data.get('vibe', 'warm')
    
    # Get user statistics
    interviews = Interview.query.filter_by(user_id=user_id).all()
    total_interviews = len(interviews)
    avg_score = 0.0
    recent_domain = None
    if total_interviews > 0:
        avg_score = round(sum(i.score for i in interviews) / total_interviews, 1)
        recent_domain = interviews[-1].domain_rel.domain_name if interviews[-1].domain_rel else None

    # Construct context-aware prompt for Gemini
    stats_context = ""
    if total_interviews > 0:
        stats_context = f"They have completed {total_interviews} mock interviews with an average score of {avg_score}/10."
        if recent_domain:
            stats_context += f" Their most recent practice session was in the '{recent_domain}' domain."
    else:
        stats_context = "They are brand new and about to take their very first interview session."

    prompt = (
        f"You are a mock interview coach giving a quick, encouraging pep talk to {user.name}.\n"
        f"Current status: {stats_context}\n"
        f"The requested vibe/style of the pep talk is '{vibe}' (e.g., warm, hype, zen, sassy).\n\n"
        "Generate a brief, highly motivating 2-3 sentence response. "
        "Make it engaging, positive, reduce their stress, and build their confidence.\n"
        "Format your response strictly as a JSON object with a single key:\n"
        "- \"pep_talk\": The generated pep talk text.\n"
        "Do NOT include any markdown code blocks, just raw JSON."
    )

    fallback_map = {
        'warm': f"Hey {user.name}, take a deep breath. You have put in the work, and your preparation is paying off. Focus on one question at a time and show them what you're made of. I believe in you!",
        'hype': f"Listen up, {user.name}! You are an absolute coding champion! Let's get out there, crush this mock interview, and dominate those questions! Let's go! 🔥",
        'zen': f"Calm your mind, {user.name}. Let go of any expectations or self-doubt. The knowledge is already within you. Speak with clarity and let your natural abilities flow.",
        'sassy': f"Oh, come on, {user.name}! You're too talented to be sitting here stress-sweating. Go in there, show that AI who the real boss is, and leave no doubt! You got this, honey!"
    }
    
    fallback = {"pep_talk": fallback_map.get(vibe, fallback_map['warm'])}
    
    pep_talk_data = robust_gemini_json(prompt, fallback)
    if not isinstance(pep_talk_data, dict):
        pep_talk_data = fallback
        
    message = pep_talk_data.get("pep_talk", fallback["pep_talk"])

    return jsonify({'pep_talk': message}), 200


@api.route('/debug-arena', methods=['GET'])
@jwt_required()
def get_debug_arena():
    category = request.args.get('category', 'languages')
    
    category_prompts = {
        'languages': "JavaScript programming language traps, weird scoping, closures, prototype chain, variable hoisting, and object binding tricks",
        'bugs': "general programming errors, buffer overflows, pointer reference errors, memory allocation crashes, and data race conditions in C/C++ or Java",
        'riddles': "tricky logic code riddles, clever arithmetic hacks, recursion puzzles, and bitwise operations with unexpected values",
        'future': "Python traps, list comprehension scoping, mutable default arguments, comparison cache bugs, and slice referencing hazards"
    }
    
    selected_topic = category_prompts.get(category, category_prompts['languages'])
    
    prompt = (
        f"Generate exactly 3 unique, engaging code debugging trivia puzzles about: {selected_topic}.\n"
        "Each puzzle must contain a code snippet with a subtle, interesting programming bug or quirky output behavior.\n"
        "Format the response strictly as a JSON array of 3 objects, containing these exact keys:\n"
        "- \"category\": A short tag representing the bug name (e.g., 'Closure Scope', 'Mutable Default', 'Integer Overflow').\n"
        "- \"question\": A short question (e.g., 'What is causing the bug?' or 'What does this code print?').\n"
        "- \"code_snippet\": A multi-line string of the buggy code snippet. Use 2-space indentation, standard comments, and keep it under 15 lines.\n"
        "- \"options\": A JSON array of exactly 4 choices (strings) explaining the issue or showing output values.\n"
        "- \"correct_index\": The index of the correct answer (0, 1, 2, or 3).\n"
        "- \"explanation\": A short, witty explanation of why that option is correct and how to fix it.\n\n"
        "Do NOT include markdown block markers (like ```json), conversational greetings, or introductory text. Return only the raw JSON array."
    )
    
    fallback_questions = {
        'languages': [
            {
                "category": "Closure Scope",
                "question": "What will this code print to the console when run?",
                "code_snippet": "for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 100);\n}",
                "options": ["0, 1, 2", "3, 3, 3", "undefined, undefined, undefined", "It throws a ReferenceError"],
                "correct_index": 1,
                "explanation": "Because 'var' is function-scoped rather than block-scoped, all timeouts reference the exact same 'i' variable, which has reached 3 by the time the timeouts execute. Changing it to 'let' fixes it!"
            },
            {
                "category": "Hoisting Riddle",
                "question": "What is output by this JavaScript snippet?",
                "code_snippet": "var name = 'Glowy';\n(function() {\n  console.log(name);\n  var name = 'AI';\n})();",
                "options": ["'Glowy'", "'AI'", "undefined", "ReferenceError: name is not defined"],
                "correct_index": 2,
                "explanation": "Variable declarations are hoisted to the top of their function scope, but initialization is not. So the local declaration shadows the global 'name', resolving to undefined at execution."
            },
            {
                "category": "Addition Coercion",
                "question": "What is the result of adding an array and an object in JS?",
                "code_snippet": "const res = [] + {};\nconsole.log(typeof res);",
                "options": ["'object'", "'array'", "'string'", "'undefined'"],
                "correct_index": 2,
                "explanation": "Javascript converts both the empty array [] and empty object {} to strings ('') and ('[object Object]') before concatenating, giving the string '[object Object]'."
            }
        ],
        'bugs': [
            {
                "category": "Array Pointer",
                "question": "What is the bug in this C snippet accessing numbers?",
                "code_snippet": "int arr[5] = {1, 2, 3, 4, 5};\nfor(int i = 0; i <= 5; i++) {\n  printf(\"%d \", arr[i]);\n}",
                "options": ["Syntax error in loop header", "Off-by-one index out of bounds on loop exit", "Memory allocation crash on startup", "Print statement requires typecasting"],
                "correct_index": 1,
                "explanation": "C arrays are 0-indexed, meaning valid indices range from 0 to 4. Accessing arr[5] is an out-of-bounds read, causing undefined behavior!"
            },
            {
                "category": "Null Pointer Dereference",
                "question": "What happens if you run this Java snippet?",
                "code_snippet": "String text = null;\nif (text != null & text.length() > 0) {\n  System.out.println(text);\n}",
                "options": ["It compiles and runs without issues", "Compilation failure due to syntax", "NullPointerException is thrown", "Text is printed"],
                "correct_index": 2,
                "explanation": "Using a single '&' instead of '&&' performs a bitwise/logical AND that evaluates BOTH sides. Since 'text' is null, evaluating text.length() causes a NullPointerException."
            },
            {
                "category": "Float Equality Trap",
                "question": "Why does this Java code snippet print 'Inequal'?",
                "code_snippet": "double a = 0.1 + 0.2;\nif (a == 0.3) {\n  System.out.println(\"Equal\");\n} else {\n  System.out.println(\"Inequal\");\n}",
                "options": ["a evaluates to exactly 0.30000000000000004", "a evaluates to exactly 0.299999999", "double comparisons are not supported in Java", "0.3 cannot be represented as a double constant"],
                "correct_index": 0,
                "explanation": "Floating-point numbers are represented in binary (IEEE 754). Decimals like 0.1 and 0.2 have no exact representation, resulting in a small rounding error when added (0.30000000000000004)."
            }
        ],
        'riddles': [
            {
                "category": "Precedence Puzzle",
                "question": "What does this expression evaluate to in most C-like languages?",
                "code_snippet": "int result = 5 + 10 * 2 / 2 - 5;\nprintf(\"%d\", result);",
                "options": ["10", "5", "0", "15"],
                "correct_index": 0,
                "explanation": "Operator precedence evaluates multiplication and division first (left to right): 10 * 2 = 20, 20 / 2 = 10. Then addition and subtraction: 5 + 10 - 5 = 10."
            },
            {
                "category": "XOR Swapping",
                "question": "What does this variable swap achieve if y starts as 5 and x starts as 3?",
                "code_snippet": "x = x ^ y;\ny = x ^ y;\nx = x ^ y;",
                "options": ["It sets both x and y to 0", "It sets x to 8 and y to 8", "It successfully swaps the values of x and y", "It causes a compilation overflow error"],
                "correct_index": 2,
                "explanation": "This is a classic XOR swap algorithm that exchanges variables in place without using temporary auxiliary variables!"
            },
            {
                "category": "Recursion Depth",
                "question": "What happens when you run this recursive factorial logic?",
                "code_snippet": "int fact(int n) {\n  return n * fact(n - 1);\n}",
                "options": ["It calculates factorial of n", "It causes a Stack Overflow error", "It returns n directly", "It enters compilation lock"],
                "correct_index": 1,
                "explanation": "There is no base case (e.g., if n <= 1 return 1), meaning the function will call itself infinitely until the call stack runs out of memory, causing a Stack Overflow."
            }
        ],
        'future': [
            {
                "category": "Mutable Default Parameter",
                "question": "What is printed by this Python snippet?",
                "code_snippet": "def append_item(val, items=[]):\n  items.append(val)\n  return items\nprint(append_item(1))\nprint(append_item(2))",
                "options": ["[1] and [2]", "[1] and [1, 2]", "[1, 2] and [1, 2]", "An AttributeError is thrown"],
                "correct_index": 1,
                "explanation": "In Python, default arguments are evaluated once when the function is defined, not when called. The list is reused between calls, accumulating values!"
            },
            {
                "category": "Integer Cache Comparison",
                "question": "What are the output values for 'a is b' vs 'c is d'?",
                "code_snippet": "a = 256\nb = 256\nc = 257\nd = 257\nprint(a is b, c is d)",
                "options": ["True True", "False False", "True False", "False True"],
                "correct_index": 2,
                "explanation": "Python caches integer objects in the range [-5, 256] for performance. 256 references the cached object (is True), while 257 instantiates a new object (is False)."
            },
            {
                "category": "List Scoping Trap",
                "question": "What does this list comprehension print in Python 3?",
                "code_snippet": "x = 'Global'\nlist_comp = [x for x in ['Local']]\nprint(x)",
                "options": ["'Global'", "'Local'", "['Local']", "NameError: x is not defined"],
                "correct_index": 0,
                "explanation": "In Python 3, list comprehensions have their own local scope, preventing the loop variable 'x' from overwriting or shadowing the global 'x' variable. It prints 'Global'!"
            }
        ]
    }
    
    fallback = fallback_questions.get(category, fallback_questions['languages'])
    
    trivia_data = robust_gemini_json(prompt, fallback)
    if not isinstance(trivia_data, list) or len(trivia_data) == 0:
        trivia_data = fallback
        
    return jsonify(trivia_data), 200


# --- RESUME ANALYZER ROUTES ---

@api.route('/upload-resume', methods=['POST'])
@jwt_required()
def upload_resume():
    user_id = get_jwt_identity()
    if 'resume' not in request.files:
        return jsonify({'message': 'No file uploaded'}), 400
        
    file = request.files['resume']
    if file.filename == '':
        return jsonify({'message': 'No selected file'}), 400
        
    if not file.filename.lower().endswith('.pdf'):
        return jsonify({'message': 'Only PDF resumes are supported'}), 400
        
    try:
        # Extract text from PDF
        pdf_reader = PyPDF2.PdfReader(file)
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() or ""
            
        if not text.strip():
            return jsonify({'message': 'Could not extract text from this PDF. Ensure it contains text, not just scanned images.'}), 400
            
        # Send text to Gemini for ATS feedback
        prompt = (
            "Analyze the following resume text and provide a professional feedback report. "
            "Evaluate formatting, ATS compatibility, missing critical skills for modern industry, "
            "and suggest improvement steps.\n\n"
            f"Resume Text:\n{text}\n\n"
            "Format your feedback strictly as a JSON object containing:\n"
            "- \"ats_score\": An integer between 0 and 100.\n"
            "- \"missing_skills\": A list of strings listing standard missing technical/soft skills.\n"
            "- \"formatting_feedback\": A text block giving constructive advice on the visual style and structure.\n"
            "- \"recommended_technologies\": A list of strings suggesting libraries, languages, or tools to learn.\n"
            "- \"suggested_improvements\": A list of action items to improve the resume."
        )
        
        fallback = {
            "ats_score": 60,
            "missing_skills": ["Cloud Architecture", "Unit Testing"],
            "formatting_feedback": "The format is readable, but it could be improved by using standard headings and clear date formatting.",
            "recommended_technologies": ["Docker", "Git", "React"],
            "suggested_improvements": ["Add numeric metrics to describe project impacts.", "Highlight specific tech stack keywords."]
        }
        
        analysis_feedback = robust_gemini_json(prompt, fallback)
        
        # Save analysis
        analysis = ResumeAnalysis(
            user_id=user_id,
            uploaded_resume=file.filename,
            feedback=json.dumps(analysis_feedback)
        )
        db.session.add(analysis)
        db.session.commit()
        
        return jsonify({
            'id': analysis.id,
            'uploaded_resume': file.filename,
            'feedback': analysis_feedback
        }), 200
        
    except Exception as e:
        print(f"Error processing resume: {e}")
        return jsonify({'message': f'Error processing file: {str(e)}'}), 500


# --- ADMIN CONTROL PANEL ROUTES ---

# Middleware to verify if admin
def admin_required(fn):
    # This wrapper will be used together with jwt_required
    def wrapper(*args, **kwargs):
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user or user.role != 'admin':
            return jsonify({'message': 'Admin access required'}), 403
        return fn(*args, **kwargs)
    wrapper.__name__ = fn.__name__
    return wrapper


@api.route('/admin/users', methods=['GET'])
@jwt_required()
@admin_required
def admin_get_users():
    users = User.query.all()
    return jsonify([u.to_dict() for u in users]), 200


@api.route('/admin/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
@admin_required
def admin_delete_user(user_id):
    current_admin_id = get_jwt_identity()
    if str(current_admin_id) == str(user_id):
        return jsonify({'message': 'Cannot delete your own admin account'}), 400
        
    user = User.query.get(user_id)
    if not user:
        return jsonify({'message': 'User not found'}), 404
        
    db.session.delete(user)
    db.session.commit()
    return jsonify({'message': f'User {user.name} deleted successfully'}), 200


@api.route('/admin/questions', methods=['POST'])
@jwt_required()
@admin_required
def admin_add_question():
    data = request.get_json()
    if not data or not data.get('domain_id') or not data.get('question') or not data.get('difficulty'):
        return jsonify({'message': 'Missing fields'}), 400
        
    domain = Domain.query.get(data['domain_id'])
    if not domain:
        return jsonify({'message': 'Domain not found'}), 404
        
    question = Question(
        domain_id=data['domain_id'],
        question=data['question'],
        difficulty=data['difficulty']
    )
    db.session.add(question)
    db.session.commit()
    return jsonify({
        'message': 'Question added successfully',
        'question': question.to_dict()
    }), 201


@api.route('/admin/stats', methods=['GET'])
@jwt_required()
@admin_required
def admin_stats():
    total_users = User.query.filter_by(role='user').count()
    total_interviews = Interview.query.count()
    
    # Average score across all interviews
    all_interviews = Interview.query.all()
    avg_score = 0.0
    if all_interviews:
        avg_score = round(sum(i.score for i in all_interviews) / len(all_interviews), 2)
        
    # Domain frequency breakdown
    domain_interviews = {}
    for i in all_interviews:
        d_name = i.domain_rel.domain_name if i.domain_rel else "Unknown"
        domain_interviews[d_name] = domain_interviews.get(d_name, 0) + 1
        
    popular_domains = [
        {'domain': name, 'count': count}
        for name, count in domain_interviews.items()
    ]
    popular_domains.sort(key=lambda x: x['count'], reverse=True)
    
    # Recent activity logs (users who took interviews)
    recent_activity = []
    for i in all_interviews[-15:]: # Latest 15 system-wide
        recent_activity.append({
            'id': i.id,
            'user_name': i.user.name if i.user else "Deleted User",
            'domain_name': i.domain_rel.domain_name if i.domain_rel else "General",
            'score': round(i.score, 2),
            'date': i.date.strftime('%Y-%m-%d %H:%M')
        })
    recent_activity.reverse()
    
    return jsonify({
        'total_users': total_users,
        'total_interviews': total_interviews,
        'avg_score': avg_score,
        'popular_domains': popular_domains,
        'recent_activity': recent_activity
    }), 200
