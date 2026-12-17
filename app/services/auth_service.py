from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy import text
from flask import current_app, session
from flask_login import login_user, logout_user
from app.models import User, Admin
from app import db
from app.utils import secure_unique_filename
from app.services.notification_service import send_single_notification
import os

class AuthenticationError(Exception):
    """Custom exception for login failures"""
    pass

def user_register(first_name, middle_name, last_name, email, phone_number, password, password2, verification_doc, user_type, business_title, business_description, business_website, year_founded, position_title):
    try:
        if not password == password2:
            raise AuthenticationError('Passwords do not match.')
        
        # --- File and Data Preparation ---
        middle_name_cleaned = middle_name if middle_name else None
        hashed_pw = generate_password_hash(password, method='pbkdf2:sha256')
        verification_doc_filename = secure_unique_filename(verification_doc.filename, email)
        verification_doc_filepath = os.path.join(current_app.config['UPLOAD_FOLDER_VERIFICATION_DOC'], verification_doc_filename)
        verification_doc_db_path = f'uploads/verificationdocs/{verification_doc_filename}'
        
        # --- Database Interaction ---
        verification_doc.save(verification_doc_filepath)

        sql = text("""
            CALL create_user(:p_first_name, :p_middle_name, :p_last_name, :p_email, :p_phone_number, :p_hashed_password, :p_verification_doc_path, :p_user_type, :p_business_title, :p_business_description, :p_business_website, :p_year_founded, :p_position_title, @p_new_user_id)
        """)
        params = {
            'p_first_name': first_name,
            'p_middle_name': middle_name or None,
            'p_last_name': last_name,
            'p_email': email,
            'p_phone_number': phone_number,
            'p_hashed_password': hashed_pw,
            'p_verification_doc_path': verification_doc_db_path,
            'p_user_type': user_type,
            'p_business_title': business_title,
            'p_business_description': business_description,
            'p_business_website': business_website or None,
            'p_year_founded': int(year_founded) if year_founded else None,
            'p_position_title': position_title
        }
        db.session.execute(sql, params)

        row = db.session.execute(text('SELECT @p_new_user_id')).fetchone()
        new_user_id = row[0] if row else None

        db.session.commit()

        if not new_user_id:
            raise Exception('Database Error: User was not created.')
        
        new_user = db.session.get(User, new_user_id)

        # --- Post-Registration Business Logic ---
        login_user(new_user, remember=True)
        session.permanent = True
        send_single_notification(new_user.user_id, 'Welcome', 'Welcome to JobHunt!')

        return new_user
    
    except Exception as e:
        db.session.rollback()
        if 'verification_doc_filepath' in locals() and os.path.exists(verification_doc_filepath):
            os.remove(verification_doc_filepath)
        print(f'Server error occurred: {e}')
        raise e
        
def user_login(email, password):
    try:
        user_row = db.session.execute(text('SELECT * FROM user WHERE email = :email'), {'email': email}).fetchone()
        if not user_row:
            raise AuthenticationError('Invalid email or password.')

        if not check_password_hash(user_row.hashed_password, password):
            raise AuthenticationError('Invalid email or password.')
        
        user = db.session.get(User, user_row.user_id)

        # --- Business Logic: Session Management ---
        login_user(user, remember=True)
        session.permanent = True
        
        return user
    
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def admin_login(username, password):
    try:
        admin_acc = db.session.execute(text('SELECT * FROM admin WHERE username = :username AND password = :password'), {
            'username': username, 'password': password
        }).fetchone()
        if not admin_acc:
            raise AuthenticationError('Invalid username or password.')
        
        admin = Admin(**admin_acc._mapping)

        # --- Business Logic: Session Management ---
        login_user(admin, remember=True)
        session.permanent = True
        
        return admin
    
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def user_logout():
    """Logs the current user out."""
    logout_user()
