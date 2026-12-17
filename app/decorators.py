from functools import wraps
from flask import abort, render_template
from flask_login import current_user
from app.models import Admin

def applicant_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if isinstance(current_user, Admin):
             abort(403)
        
        if current_user.user_type.value != 'A':
            abort(403)
        return f(*args, **kwargs)
    return decorated_function

def employer_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if current_user.user_type.value != 'E':
            abort(403)
        return f(*args, **kwargs)
    return decorated_function

def verified_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if hasattr(current_user, 'status'):
            if current_user.status.value != 'Verified':
                return render_template('account_not_verified.html', status=current_user.status.value)
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated:
            abort(403)
        
        if not isinstance(current_user, Admin):
            abort(403)
        
        return f(*args, **kwargs)
    return decorated_function