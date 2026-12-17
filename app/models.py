from flask_login import UserMixin
from sqlalchemy.sql import func
from . import db
import enum

class UserType(enum.Enum):
    A = 'A'
    E = 'E'

class UserStatus(enum.Enum):
    Pending = 'Pending'
    Verified = 'Verified'
    Rejected = 'Rejected'

class User(db.Model, UserMixin):
    __tablename__ = 'user'

    user_id = db.Column(db.Integer, primary_key=True)
    profile_picture = db.Column(db.Text, nullable=True)
    first_name = db.Column(db.String(50), nullable=False)
    middle_name = db.Column(db.String(50), nullable=True)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    phone_number = db.Column(db.String(20), unique=True, nullable=False)
    hashed_password = db.Column(db.String(200), nullable=False)
    verification_doc = db.Column(db.Text, nullable=False)
    user_type = db.Column(db.Enum(UserType), nullable=False)
    status = db.Column(db.Enum(UserStatus), nullable=False)
    date_registered = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)

    applicant_additional_details = db.relationship('Applicant', backref='user', uselist=False, cascade='all, delete')
    employer_additional_details = db.relationship('Employer', backref='user', uselist=False, cascade='all, delete')
    notifications = db.relationship('Notification', backref='user', cascade='all, delete')

    def get_id(self):
        return f'user_{self.user_id}'
    
    @property
    def is_admin(self):
        return False

    def to_dict(self):
        return {
            'user_id': self.user_id,
            'profile_picture': self.profile_picture,
            'first_name': self.first_name,
            'middle_name': self.middle_name,
            'last_name': self.last_name,
            'email': self.email,
            'phone_number': self.phone_number,
            'hashed_password': self.hashed_password,
            'verification_doc': self.verification_doc,
            'user_type': self.user_type.value if self.user_type else None,
            'status': self.status.value if self.status else None,
            'date_registered': self.date_registered.isoformat() if self.date_registered else None,
            'is_admin': self.is_admin
        }

class Applicant(db.Model):
    __tablename__ = 'applicant'

    user_id = db.Column(db.Integer, db.ForeignKey('user.user_id', ondelete='CASCADE'), primary_key=True)
    about = db.Column(db.String(500), nullable=True)
    skills = db.Column(db.JSON, nullable=True)
    location = db.Column(db.String(50), nullable=True)
    education = db.Column(db.JSON, nullable=True)
    experiences = db.Column(db.JSON, nullable=True)

    jobs_applied = db.relationship('JobApplication', backref='applicant', cascade='all, delete')

    def to_dict(self):
        return {
            'user_id': self.user_id,
            'about': self.about,
            'skills': self.skills,
            'location': self.location,
            'education': self.education,
            'experiences': self.experiences
        }

class Employer(db.Model):
    __tablename__ = 'employer'

    user_id = db.Column(db.Integer, db.ForeignKey('user.user_id', ondelete='CASCADE'), primary_key=True)
    business_title = db.Column(db.String(50), nullable=False, unique=True)
    business_description = db.Column(db.String(500), nullable=False)
    business_website = db.Column(db.String(100), nullable=True)
    year_founded = db.Column(db.Integer, nullable=True)
    position_title = db.Column(db.String(50), nullable=False)

    jobs_posted = db.relationship('Job', backref='employer', foreign_keys='Job.employer_id', cascade='all, delete')

    def to_dict(self):
        return {
            'user_id': self.user_id,
            'business_title': self.business_title,
            'business_description': self.business_description,
            'business_website': self.business_website,
            'year_founded': self.year_founded,
            'position_title': self.position_title
        }
    
class JobType(db.Model):
    __tablename__ = 'jobtype'

    job_type_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    description = db.Column(db.Text, nullable=False)

    job_type = db.relationship('Job', backref='jobtype', foreign_keys='Job.employment_type')

    def to_dict(self):
        return {
            'job_type_id': self.job_type_id,
            'name': self.name,
            'description': self.description
        }

class JobStatus(enum.Enum):
    Open = 'Open'
    Closed = 'Closed'

class Job(db.Model):
    __tablename__ = 'job'
    
    job_id = db.Column(db.Integer, primary_key=True)
    employer_id = db.Column(db.Integer, db.ForeignKey('employer.user_id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=False)
    requirements = db.Column(db.Text, nullable=False)
    location = db.Column(db.String(50), nullable=False)
    employment_type = db.Column(db.Integer, db.ForeignKey('jobtype.job_type_id'), nullable=False)
    salary_range = db.Column(db.String(50), nullable=False)
    status = db.Column(db.Enum(JobStatus), nullable=False)
    date_posted = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)
    no_of_applicants = db.Column(db.Integer, server_default='0', nullable=False)

    applicants = db.relationship('JobApplication', backref='job', cascade='all, delete')

    def to_dict(self):
        employer_details = self.employer
        user_details = employer_details.user if employer_details else None

        return {
            'job_id': self.job_id,
            'employer_id': self.employer_id,
            'title': self.title,
            'description': self.description,
            'requirements': self.requirements,
            'location': self.location,
            'employment_type': self.employment_type,
            'salary_range': self.salary_range,
            'status': self.status.value if self.status else None,
            'date_posted': self.date_posted.isoformat() if self.date_posted else None,
            'no_of_applicants': self.no_of_applicants,
            'business_title': employer_details.business_title if employer_details else None,
            'first_name': user_details.first_name if user_details else None,
            'last_name': user_details.last_name if user_details else None
        }
    
class JobAudit(db.Model):
    __tablename__ = 'jobaudit'

    job_audit_id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, nullable=False)
    employer_id = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=False)
    requirements = db.Column(db.Text, nullable=False)
    location = db.Column(db.String(50), nullable=False)
    employment_type = db.Column(db.Integer, nullable=False)
    salary_range = db.Column(db.String(50), nullable=False)
    status = db.Column(db.Enum(JobStatus), nullable=False)
    date_posted = db.Column(db.DateTime(timezone=True), nullable=False)
    no_of_applicants = db.Column(db.Integer, nullable=False)
    action = db.Column(db.String(50), nullable=False)
    date_audit = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)

    def to_dict(self):
        return {
            'job_audit_id': self.job_audit_id,
            'job_id': self.job_id,
            'employer_id': self.employer_id,
            'title': self.title,
            'description': self.description,
            'requirements': self.requirements,
            'location': self.location,
            'employment_type': self.employment_type,
            'salary_range': self.salary_range,
            'status': self.status.value if self.status else None,
            'date_posted': self.date_posted.isoformat() if self.date_posted else None,
            'no_of_applicants': self.no_of_applicants,
            'action': self.action,
            'date_audit': self.date_audit
        }

class JobApplicationStatus(enum.Enum):
    Pending = 'Pending'
    Accepted = 'Accepted'
    Rejected = 'Rejected'
    Withdrawn = 'Withdrawn'

class JobApplication(db.Model):
    __tablename__ = 'jobapplication'

    application_id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey('job.job_id', ondelete='CASCADE'), nullable=False)
    applicant_id = db.Column(db.Integer, db.ForeignKey('applicant.user_id', ondelete='CASCADE'), nullable=False)
    application_date = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)
    status = db.Column(db.Enum(JobApplicationStatus), nullable=False)
    status_change_date = db.Column(db.DateTime(timezone=True), nullable=True)
    resume_file = db.Column(db.Text, nullable=False)
    cover_letter = db.Column(db.Text, nullable=False)
    reason = db.Column(db.String(200), nullable=True)
    is_deleted_by_applicant = db.Column(db.Integer, server_default='0', nullable=False)
    is_deleted_by_employer = db.Column(db.Integer, server_default='0', nullable=False)

    def to_dict(self):
        return {
            'application_id': self.application_id,
            'job_id': self.job_id,
            'applicant_id': self.applicant_id,
            'application_date': self.application_date.isoformat() if self.application_date else None,
            'status': self.status.value if self.status else None,
            'status_change_date': self.status_change_date.isoformat() if self.status_change_date else None,
            'resume_file': self.resume_file,
            'cover_letter': self.cover_letter,
            'reason': self.reason,
            'is_deleted_by_applicant': self.is_deleted_by_applicant,
            'is_deleted_by_employer': self.is_deleted_by_employer
        }
    
class NotificationType(enum.Enum):
    Welcome = 'Welcome'
    Job = 'Job'
    Applicant = 'Applicant'
    Application = 'Application'

class Notification(db.Model):
    __tablename__ = 'notification'

    notif_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.user_id', ondelete='CASCADE'), nullable=False)
    type = db.Column(db.Enum(NotificationType), nullable=False)
    message = db.Column(db.Text, nullable=False)
    date_sent = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)
    is_read = db.Column(db.Integer, server_default='0', nullable=False)

    def to_dict(self):
        return {
            'notif_id': self.notif_id,
            'user_id': self.user_id,
            'type': self.type.value if self.type else None,
            'message': self.message,
            'date_sent': self.date_sent.isoformat() if self.date_sent else None,
            'is_read': self.is_read
        }

class Admin(db.Model, UserMixin):
    __tablename__ = 'admin'

    admin_id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), nullable=False)
    password = db.Column(db.String(25), nullable=False)

    audits_performed = db.relationship('UserStatusAudit', back_populates='auditor')

    def get_id(self):
        return f'admin_{self.admin_id}'
    
    @property
    def is_admin(self):
        return True
    
    def to_dict(self):
        return {
            'admin_id': self.admin_id,
            'username': self.username,
            'password': self.password,
            'is_admin': self.is_admin
        }
    
class UserStatusAudit(db.Model):
    __tablename__ = 'userstatusaudit'

    user_status_audit_id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(db.Integer, nullable=False)
    full_name = db.Column(db.String(152), nullable=False)
    email = db.Column(db.String(150), nullable=False)
    user_type = db.Column(db.Enum(UserType), nullable=False)
    date_registered = db.Column(db.DateTime(timezone=True), nullable=False)
    updated_status = db.Column(db.String(20), nullable=False)
    updated_by = db.Column(db.Integer, db.ForeignKey('admin.admin_id'), nullable=False)
    date_audited = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationship to the Admin user who performed the update.
    auditor = db.relationship('Admin', back_populates='audits_performed')

    def to_dict(self):
        return {
            'user_status_audit_id': self.user_status_audit_id,
            'user_id': self.user_id,
            'full_name': self.full_name,
            'email': self.email,
            'user_type': self.user_type.value if self.user_type else None,
            'date_registered': self.date_registered.isoformat() if self.date_registered else None,
            'updated_status': self.updated_status,
            'updated_by': self.updated_by,
            'date_audited': self.date_audited.isoformat() if self.date_audited else None
        }