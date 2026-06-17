from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum('user', 'admin'), default='user')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    interviews = db.relationship('Interview', backref='user', cascade='all, delete-orphan', lazy=True)
    resume_analyses = db.relationship('ResumeAnalysis', backref='user', cascade='all, delete-orphan', lazy=True)

    def set_password(self, password):
        self.password = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password, password)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Domain(db.Model):
    __tablename__ = 'domains'
    
    id = db.Column(db.Integer, primary_key=True)
    domain_name = db.Column(db.String(255), unique=True, nullable=False)
    
    # Relationships
    questions = db.relationship('Question', backref='domain', cascade='all, delete-orphan', lazy=True)
    interviews = db.relationship('Interview', backref='domain_rel', cascade='all, delete-orphan', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'domain_name': self.domain_name
        }


class Question(db.Model):
    __tablename__ = 'questions'
    
    id = db.Column(db.Integer, primary_key=True)
    domain_id = db.Column(db.Integer, db.ForeignKey('domains.id', ondelete='CASCADE'), nullable=False)
    question = db.Column(db.Text, nullable=False)
    difficulty = db.Column(db.Enum('beginner', 'intermediate', 'advanced'), default='beginner')

    def to_dict(self):
        return {
            'id': self.id,
            'domain_id': self.domain_id,
            'question': self.question,
            'difficulty': self.difficulty
        }


class Interview(db.Model):
    __tablename__ = 'interviews'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    domain_id = db.Column(db.Integer, db.ForeignKey('domains.id', ondelete='CASCADE'), nullable=False)
    score = db.Column(db.Float, default=0.0)
    date = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    answers = db.relationship('Answer', backref='interview', cascade='all, delete-orphan', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'domain_id': self.domain_id,
            'domain_name': self.domain_rel.domain_name if self.domain_rel else None,
            'score': self.score,
            'date': self.date.isoformat() if self.date else None
        }


class Answer(db.Model):
    __tablename__ = 'answers'
    
    id = db.Column(db.Integer, primary_key=True)
    interview_id = db.Column(db.Integer, db.ForeignKey('interviews.id', ondelete='CASCADE'), nullable=False)
    question = db.Column(db.Text, nullable=False)
    user_answer = db.Column(db.Text, nullable=True)
    ai_feedback = db.Column(db.Text, nullable=True)  # Can be a JSON string of strengths, weaknesses, tips, etc.
    score = db.Column(db.Float, default=0.0)

    def to_dict(self):
        return {
            'id': self.id,
            'interview_id': self.interview_id,
            'question': self.question,
            'user_answer': self.user_answer,
            'ai_feedback': self.ai_feedback,
            'score': self.score
        }


class ResumeAnalysis(db.Model):
    __tablename__ = 'resume_analysis'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    uploaded_resume = db.Column(db.String(255), nullable=True)
    feedback = db.Column(db.Text, nullable=True)  # Can be JSON string of ATS score, missing skills, etc.
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'uploaded_resume': self.uploaded_resume,
            'feedback': self.feedback,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
