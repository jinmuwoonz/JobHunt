USE jobhunt_db;

-- INSERT JOB TYPES
INSERT INTO jobhunt_db.jobtype (job_type_id, name, description) VALUES 
(1, 'Full-time', 'Standard employment involving a 35-40 hour work week.'),
(2, 'Part-time', 'Employment with fewer hours than a full-time schedule.'),
(3, 'Contract', 'Employment for a fixed period or specific project.'),
(4, 'Internship', 'Temporary position for training and professional experience.'),
(5, 'Remote', 'Work performed from a location outside the company office.');

-- STORED PROC FOR USER APPROVAL
DELIMITER //
CREATE PROCEDURE process_user_approval(IN p_user_id INT, IN p_action VARCHAR(20), IN p_admin_id INT)
BEGIN
    DECLARE v_full_name VARCHAR(152);
    DECLARE v_email VARCHAR(150);
    DECLARE v_user_type CHAR(1);
    DECLARE v_date_registered DATETIME;

    START TRANSACTION;
    IF p_action NOT IN ('Pending', 'Verified', 'Rejected') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid action specified';
    END IF;

    SELECT CONCAT_WS(' ', first_name, middle_name, last_name), email, user_type, date_registered
    INTO v_full_name, v_email, v_user_type, v_date_registered
    FROM user
    WHERE user_id = p_user_id;
    
    INSERT INTO userstatusaudit (user_id, full_name, email, user_type, date_registered, updated_status, updated_by)
    VALUES (p_user_id, v_full_name, v_email, v_user_type, v_date_registered, p_action, p_admin_id);
    
    UPDATE user
    SET status = p_action
    WHERE user_id = p_user_id;

    COMMIT;
END//
DELIMITER ;

-- STORED PROC FOR CREATING USER
DELIMITER //
CREATE PROCEDURE create_user(IN p_first_name VARCHAR(50), IN p_middle_name VARCHAR(50), IN p_last_name VARCHAR(50), IN p_email VARCHAR(150), IN p_phone_number VARCHAR(20), IN p_hashed_password VARCHAR(200), IN p_verification_doc TEXT, IN p_user_type CHAR(1), IN p_business_title VARCHAR(50), IN p_business_description TEXT, IN p_business_website VARCHAR(100), IN p_year_founded INT, IN p_position_title VARCHAR(50), OUT p_new_user_id INT)
BEGIN
	DECLARE new_user_id INT;
    
    START TRANSACTION;
		IF EXISTS(SELECT 1 FROM user WHERE email = p_email) THEN
			SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Error: Email already exists.';
        END IF;
        
        INSERT INTO user (first_name, middle_name, last_name, email, phone_number, hashed_password, verification_doc, user_type, status)
        VALUES (p_first_name, p_middle_name, p_last_name, p_email, p_phone_number, p_hashed_password, p_verification_doc, p_user_type, 'Pending');
        
        SET new_user_id = LAST_INSERT_ID();
        
        IF p_user_type = 'A' THEN
			INSERT INTO applicant (user_id) VALUES (new_user_id);
		ELSEIF p_user_type = 'E' THEN
			INSERT INTO employer (user_id, business_title, business_description, business_website, year_founded, position_title)
            VALUES (new_user_id, p_business_title, p_business_description, p_business_website, p_year_founded, p_position_title);
        END IF;
    COMMIT;
    
    SET p_new_user_id = new_user_id;
END//
DELIMITER ;

-- TRIGGER FOR JOB AFTER UPDATE
DELIMITER //
CREATE TRIGGER insert_jobaudit_update
AFTER UPDATE ON jobhunt_db.job FOR EACH ROW
BEGIN
	IF OLD.status != NEW.status THEN
		SET @action_in_jobaudit = 'STATUS_UPDATE';
	ELSE
		SET @action_in_jobaudit = 'COLUMN_UPDATE';
    END IF;
    
    -- INSERT BEFORE UPDATE VALUES FIRST
    INSERT INTO jobhunt_db.jobaudit(job_id, employer_id, title, description, requirements, location, employment_type, salary_range, status, date_posted, no_of_applicants, action) VALUES
	(OLD.job_id, OLD.employer_id, OLD.title, OLD.description, OLD.requirements, OLD.location, OLD.employment_type, OLD.salary_range, OLD.status, OLD.date_posted, OLD.no_of_applicants, CONCAT('OLD', '_', @action_in_jobaudit));
    
    -- INSERT AFTER UPDATE VALUES
    INSERT INTO jobhunt_db.jobaudit(job_id, employer_id, title, description, requirements, location, employment_type, salary_range, status, date_posted, no_of_applicants, action) VALUES
	(NEW.job_id, NEW.employer_id, NEW.title, NEW.description, NEW.requirements, NEW.location, NEW.employment_type, NEW.salary_range, NEW.status, NEW.date_posted, NEW.no_of_applicants, CONCAT('NEW', '_', @action_in_jobaudit));
END//
DELIMITER ;

-- TRIGGER FOR JOB BEFORE DELETE
DELIMITER //
CREATE TRIGGER insert_notification_to_applicants
BEFORE DELETE ON jobhunt_db.job FOR EACH ROW
BEGIN
	INSERT INTO notification (user_id, type, message)
    SELECT applicant_id, 'Application', CONCAT('The job posting ', '"',OLD.title, '"', ' you applied for has been removed by the employer.')
    FROM jobapplication
    WHERE job_id = OLD.job_id;
END//
DELIMITER ;

-- TRIGGER FOR JOB AFTER DELETE
CREATE TRIGGER insert_jobaudit_delete
AFTER DELETE ON jobhunt_db.job FOR EACH ROW
INSERT INTO jobhunt_db.jobaudit(job_id, employer_id, title, description, requirements, location, employment_type, salary_range, status, date_posted, no_of_applicants, action) VALUES
(OLD.job_id, OLD.employer_id, OLD.title, OLD.description, OLD.requirements, OLD.location, OLD.employment_type, OLD.salary_range, OLD.status, OLD.date_posted, OLD.no_of_applicants, 'DELETE');

-- TRIGGER FOR JOBAPPLICATION AFTER UPDATE
DELIMITER //
CREATE TRIGGER insert_rejected_notification_to_applicant
AFTER UPDATE ON jobhunt_db.jobapplication FOR EACH ROW
BEGIN
	IF OLD.status != NEW.status THEN
		IF NEW.status = 'Rejected' THEN
			SELECT title INTO @job_title
            FROM job
            WHERE job_id = NEW.job_id;
            
			INSERT INTO notification (user_id, type, message)
            VALUES (NEW.applicant_id, 'Job', CONCAT("You've been rejected for the job ", '"', @job_title, '"', '. Reason: ', '"', NEW.reason, '"'));
        END IF;
    END IF;
END//
DELIMITER ;

-- TRIGGER FOR JOBAPPLICATION AFTER DELETE
CREATE TRIGGER decrement_no_applicants
AFTER DELETE ON jobhunt_db.jobapplication FOR EACH ROW
UPDATE jobhunt_db.job
SET no_of_applicants = no_of_applicants - 1
WHERE job_id = OLD.job_id;