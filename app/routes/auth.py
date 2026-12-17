from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
# ADDED: Import User and Employer models for validation checks
from app.models import User, Employer 
from app.services.auth_service import (
    user_register, 
    user_login, 
    admin_login, 
    user_logout,
    AuthenticationError
)

auth_bp = Blueprint('auth_bp', __name__, url_prefix='/api/auth')

@auth_bp.route('/check-session', methods=['GET'])
def check_session():
    try:
        if current_user.is_authenticated:
            return jsonify({'user': current_user.to_dict()}), 200
        return jsonify({'message': 'Not logged in'}), 401
    except Exception as e:
        print(f'Server error occurred: {e}')
        return jsonify({'message': 'A server error occurred.'}), 500

@auth_bp.route('/register', methods=['POST'])
def register():
    """Handles user registration with validation checks."""
    try:
        # 1. KUNIN MUNA ANG DATA GALING FORM
        email = request.form.get('email')
        phone_number = request.form.get('phone_number')
        user_type = request.form.get('userType')
        business_title = request.form.get('business_title')

        # 2. VALIDATION CHECKS (Para sa Invalid Modal)
        
        # Check kung existing na ang Email
        if User.query.filter_by(email=email).first():
            return jsonify({'message': 'Email address is already taken.'}), 400

        # Check kung existing na ang Phone Number
        if User.query.filter_by(phone_number=phone_number).first():
            return jsonify({'message': 'Phone number is already taken.'}), 400

        # Kung Employer, check kung existing na ang Business Title
        if user_type == 'E' and business_title:
            if Employer.query.filter_by(business_title=business_title).first():
                return jsonify({'message': 'Business Title is already taken.'}), 400

        # 3. KUNG WALANG KAPAREHO, PROCEED SA SERVICE CALL
        new_user = user_register(
            first_name=request.form.get('first_name'),
            middle_name=request.form.get('middle_name'),
            last_name=request.form.get('last_name'),
            email=email,
            phone_number=phone_number,
            password=request.form.get('password'),
            password2=request.form.get('password2'),
            verification_doc=request.files.get('verification_doc'),
            user_type=user_type,
            business_title=business_title,
            business_description=request.form.get('business_desc'),
            business_website=request.form.get('business_website'),
            year_founded=request.form.get('year_founded'),
            position_title=request.form.get('position_title')
        )
        return jsonify({'message': 'Account created.', 'user': new_user.to_dict()}), 201

    except AuthenticationError as e:
        return jsonify({'message': str(e)}), 400
    except Exception as e:
        print(f"Registration Error: {e}") # Printing error for debugging
        return jsonify({'message': 'A server error occurred during registration.'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    """Handles user login by calling the login service."""
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    try:
        user = user_login(email, password)
        
        redirect_url = 'my-applications' if user.user_type == 'A' else 'dashboard'
        
        return jsonify({'message': 'Logged in successfully.', 'user': user.to_dict(), 'redirect_url': redirect_url}), 200
    except AuthenticationError as e:
        return jsonify({'message': str(e)}), 401
    except Exception as e:
        return jsonify({'message': f'A unexpected server error occurred while logging in: {str(e)}'}), 500

@auth_bp.route('/admin-login', methods=['POST'])
def login_admin():
    """Handles admin login by calling the admin login service."""
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    try:
        admin = admin_login(username, password)
        return jsonify({'message': 'Logged in successfully.', 'user': admin.to_dict()}), 200
    except AuthenticationError as e:
        return jsonify({'message': str(e)}), 401
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@auth_bp.route('/log-out')
@login_required
def logout():
    """Handles user logout by calling the logout service."""
    try:
        user_logout()
        return jsonify({'message': 'Logged out successfully.'}), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500