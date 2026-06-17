import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
import mysql.connector

# Load environment variables
load_dotenv()

from models import db, User, Domain

def create_database():
    """Attempts to connect to MySQL and create the database if it doesn't exist."""
    db_host = os.getenv("DB_HOST", "localhost")
    db_user = os.getenv("DB_USER", "root")
    db_pass = os.getenv("DB_PASSWORD", "")
    db_name = os.getenv("DB_NAME", "ai_interview")
    
    try:
        # Connect to MySQL Server (without specifying DB name first)
        conn = mysql.connector.connect(
            host=db_host,
            user=db_user,
            password=db_pass
        )
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name}")
        cursor.close()
        conn.close()
        print(f"Database '{db_name}' checked/created successfully.")
        return True
    except Exception as e:
        print(f"Warning: Failed to connect or create database in MySQL ({e}).")
        print("Backend will attempt fallback database setup.")
        return False

def create_app():
    app = Flask(__name__)
    
    # Enable CORS
    CORS(app)
    
    # Configure JWT
    app.config['JWT_SECRET_KEY'] = os.getenv("JWT_SECRET_KEY", "super-secret-key")
    jwt = JWTManager(app)
    
    # Configure Database URI
    db_host = os.getenv("DB_HOST", "localhost")
    db_user = os.getenv("DB_USER", "root")
    db_pass = os.getenv("DB_PASSWORD", "")
    db_name = os.getenv("DB_NAME", "ai_interview")
    
    mysql_created = create_database()
    
    if mysql_created:
        # Use MySQL connection URI
        # Handle blank password formatting
        pwd_part = f":{db_pass}" if db_pass else ""
        app.config['SQLALCHEMY_DATABASE_URI'] = f"mysql+mysqlconnector://{db_user}{pwd_part}@{db_host}/{db_name}"
    else:
        # Fallback to local SQLite database in the backend directory so application remains runnable
        fallback_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fallback_interview.db")
        app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{fallback_path}"
        print(f"MySQL connection unavailable. Falling back to local SQLite at: {fallback_path}")

    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Initialize db
    db.init_app(app)
    
    # Register API blueprint
    from routes import api
    app.register_blueprint(api, url_prefix='/api')
    
    @app.route('/')
    def index():
        return jsonify({
            'message': 'TalentGlow API is running',
            'status': 'success'
        })
        
    # Seed database and setup tables
    with app.app_context():
        db.create_all()
        
        # Seed Domains if empty
        if Domain.query.count() == 0:
            initial_domains = [
                'Java', 'Python', 'C Programming', 'DBMS', 
                'Operating Systems', 'Computer Networks', 'Data Structures', 
                'Algorithms', 'HR Interview', 'Aptitude'
            ]
            for domain_name in initial_domains:
                db.session.add(Domain(domain_name=domain_name))
            db.session.commit()
            print("Domains database seeded successfully.")
            
        # Seed Default Users if none exist
        if User.query.count() == 0:
            # 1. Admin
            admin = User(name="System Administrator", email="admin@interview.com", role="admin")
            admin.set_password("adminpassword")
            db.session.add(admin)
            
            # 2. Standard User
            user = User(name="John Doe", email="user@interview.com", role="user")
            user.set_password("userpassword")
            db.session.add(user)
            
            db.session.commit()
            print("Default User and Admin seeded successfully.")
            
    return app

if __name__ == '__main__':
    app = create_app()
    # Run on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)
