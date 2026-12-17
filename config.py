# This is config.py from the root folder

import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY')  # require env var in prod
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL')  # require env var
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    UPLOAD_FOLDER_PROFILE_PIC = os.environ.get('UPLOAD_PROFILE_PICS')
    UPLOAD_FOLDER_RESUME = os.environ.get('UPLOAD_FOLDER_RESUME')
    UPLOAD_FOLDER_VERIFICATION_DOC = os.environ.get('UPLOAD_VERIFICATION_DOCS')