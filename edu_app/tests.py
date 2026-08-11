import datetime
from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model
from django.utils import timezone
from unittest.mock import patch, MagicMock
from edu_app.forms import StudentCreationForm
from edu_app.models import Subject, Chapter, Question, UserProgress, Badge, QuizAttempt

User = get_user_model()

class RegistrationFlowTests(TestCase):
    def setUp(self):
        self.register_url = reverse('register')
        self.login_url = reverse('login')
        self.dashboard_url = reverse('dashboard')

    def test_registration_view_get(self):
        # Verify GET returns status code 200 and loads register.html
        response = self.client.get(self.register_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/register.html')
        self.assertIsInstance(response.context['form'], StudentCreationForm)

    def test_registration_form_validation(self):
        # Verify that valid data submits correctly
        data = {
            'username': 'newstudent',
            'email': 'student@university.edu',
            'age': 20,
            'school_name': 'Stanford University',
            'password1': 'TutorPassword123!',
            'password2': 'TutorPassword123!'
        }
        form = StudentCreationForm(data)
        self.assertTrue(form.is_valid(), form.errors)

    def test_registration_flow_success(self):
        # Verify successful POST creates a user and redirects to dashboard
        payload = {
            'username': 'onboarded_student',
            'email': 'student@university.edu',
            'age': 20,
            'school_name': 'Stanford University',
            'password1': 'TutorPassword123!',
            'password2': 'TutorPassword123!'
        }
        response = self.client.post(self.register_url, payload)
        self.assertRedirects(response, self.dashboard_url)
        
        # Verify user database entry
        user = User.objects.filter(username='onboarded_student').first()
        self.assertIsNotNone(user)
        self.assertEqual(user.email, 'student@university.edu')
        self.assertEqual(user.age, 20)
        self.assertEqual(user.school_name, 'Stanford University')

        # Verify active session for new user
        self.assertEqual(int(self.client.session['_auth_user_id']), user.pk)


class SubjectDetailFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.user = User.objects.create_user(
            username='teststudent',
            password=self.user_password,
            email='student@tutorcross.com',
            age=21,
            school_name='Harvard University'
        )
        
        # Create subjects and chapters for testing
        self.subject = Subject.objects.create(
            title='Web Development',
            description='Learn HTML, CSS, JavaScript, and Django.'
        )
        self.chapter1 = Chapter.objects.create(
            subject=self.subject,
            title='Introduction to HTML',
            order_number=1,
            video_url='https://example.com/lecture-1'
        )
        self.chapter2 = Chapter.objects.create(
            subject=self.subject,
            title='Styling with CSS',
            order_number=2
        )

        self.subject_detail_url = reverse('subject_detail', args=[self.subject.id])
        self.invalid_subject_detail_url = reverse('subject_detail', args=[999])
        self.login_url = reverse('login')

    def test_subject_detail_unauthenticated_redirect(self):
        # Unauthenticated users should be redirected to the login page
        response = self.client.get(self.subject_detail_url)
        self.assertRedirects(response, f"{self.login_url}?next={self.subject_detail_url}")

    def test_subject_detail_authenticated_success(self):
        # Authenticated users should reach the details page successfully
        self.client.login(username='teststudent', password=self.user_password)
        response = self.client.get(self.subject_detail_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/subject_detail.html')
        self.assertEqual(response.context['subject'], self.subject)
        self.assertEqual(list(response.context['chapters']), [self.chapter1, self.chapter2])

    def test_subject_detail_not_found(self):
        # Accessing an invalid subject ID should return 404
        self.client.login(username='teststudent', password=self.user_password)
        response = self.client.get(self.invalid_subject_detail_url)
        self.assertEqual(response.status_code, 404)


class QuizFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.user = User.objects.create_user(
            username='quizstudent',
            password=self.user_password,
            email='quiz@tutorcross.com',
            age=19,
            school_name='MIT'
        )
        
        self.subject = Subject.objects.create(title='Python', description='Python basic.')
        self.chapter = Chapter.objects.create(subject=self.subject, title='Variables', order_number=1)
        
        # Create 12 questions (more than max pull of 10)
        self.questions = []
        for i in range(1, 13):
            q = Question.objects.create(
                chapter=self.chapter,
                text=f'Question {i}?',
                option_a='Correct' if i % 2 == 0 else 'Wrong',
                option_b='Wrong' if i % 2 == 0 else 'Correct',
                option_c='Wrong',
                option_d='Wrong',
                correct_answer='A' if i % 2 == 0 else 'B'
            )
            self.questions.append(q)
            
        self.quiz_url = reverse('chapter_quiz', args=[self.chapter.id])
        self.login_url = reverse('login')

    def test_quiz_unauthenticated_redirect(self):
        # Unauthenticated users should be redirected to login
        response = self.client.get(self.quiz_url)
        self.assertRedirects(response, f"{self.login_url}?next={self.quiz_url}")

    def test_quiz_get_load_random_questions(self):
        # GET request should serve up to 10 random questions
        self.client.login(username='quizstudent', password=self.user_password)
        response = self.client.get(self.quiz_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/quiz.html')
        
        # Check context
        self.assertFalse(response.context['submitted'])
        served_questions = response.context['questions']
        self.assertEqual(len(served_questions), 10)
        
        # Verify question_ids is populated as a comma-separated string
        question_ids_str = response.context['question_ids']
        self.assertTrue(len(question_ids_str.split(',')) == 10)

    def test_quiz_post_grading_failure_no_completed_chapter(self):
        # POST request with incorrect answers shouldn't level up or complete the chapter
        self.client.login(username='quizstudent', password=self.user_password)
        
        selected_questions = self.questions[:5]
        question_ids_str = ",".join(str(q.id) for q in selected_questions)
        
        # Prepare post payload: answer 2 correctly (40%, failing <60%)
        payload = {
            'question_ids': question_ids_str,
            # Correct answers: Q1: B, Q2: A, Q3: B, Q4: A, Q5: B
            f'question_{selected_questions[0].id}': 'B', # correct
            f'question_{selected_questions[1].id}': 'B', # incorrect
            f'question_{selected_questions[2].id}': 'A', # incorrect
            f'question_{selected_questions[3].id}': 'A', # correct
            f'question_{selected_questions[4].id}': 'A', # incorrect
        }
        
        response = self.client.post(self.quiz_url, payload)
        self.assertEqual(response.status_code, 200)
        
        self.assertTrue(response.context['submitted'])
        self.assertEqual(response.context['score'], 2)
        self.assertEqual(response.context['xp_earned'], 20)
        self.assertEqual(response.context['total_xp'], 20)
        self.assertEqual(response.context['level'], 1)
        self.assertFalse(response.context['leveled_up'])
        self.assertFalse(response.context['passed'])
        
        # Check that the chapter is NOT completed
        progress = UserProgress.objects.get(user=self.user)
        self.assertFalse(progress.completed_chapters.filter(id=self.chapter.id).exists())

    def test_quiz_post_success_level_up_and_completed_chapter(self):
        # POST request with correct answers should level up and complete the chapter
        self.client.login(username='quizstudent', password=self.user_password)
        
        # We take 10 questions
        selected_questions = self.questions[:10]
        question_ids_str = ",".join(str(q.id) for q in selected_questions)
        
        # Prepare post payload: answer 10 correctly (100% correct -> 100 XP -> triggers level 2)
        payload = {'question_ids': question_ids_str}
        for q in selected_questions:
            payload[f'question_{q.id}'] = q.correct_answer
            
        response = self.client.post(self.quiz_url, payload)
        self.assertEqual(response.status_code, 200)
        
        self.assertTrue(response.context['submitted'])
        self.assertEqual(response.context['score'], 10)
        self.assertEqual(response.context['xp_earned'], 100)
        self.assertEqual(response.context['total_xp'], 100)
        self.assertEqual(response.context['level'], 2)
        self.assertTrue(response.context['leveled_up'])
        self.assertTrue(response.context['passed'])
        
        # Check that the chapter is marked as completed
        progress = UserProgress.objects.get(user=self.user)
        self.assertTrue(progress.completed_chapters.filter(id=self.chapter.id).exists())


class LeaderboardFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.leaderboard_url = reverse('leaderboard')
        self.login_url = reverse('login')
        
        # Create users with varying XP points
        self.users = []
        for i in range(1, 6):
            user = User.objects.create_user(
                username=f'student_{i}',
                password=self.user_password,
                email=f'student_{i}@tutorcross.com'
            )
            # Fetch automatically instantiated progress profile
            progress = UserProgress.objects.get(user=user)
            progress.xp_points = i * 50  # 50, 100, 150, 200, 250 XP
            progress.level = (progress.xp_points // 100) + 1
            progress.save()
            self.users.append((user, progress))

    def test_leaderboard_unauthenticated_redirect(self):
        # Unauthenticated users should be redirected to login
        response = self.client.get(self.leaderboard_url)
        self.assertRedirects(response, f"{self.login_url}?next={self.leaderboard_url}")

    def test_leaderboard_authenticated_load_and_ranking_order(self):
        # Authenticated student_3 (150 XP) logs in
        target_user = self.users[2][0]  # student_3
        self.client.login(username=target_user.username, password=self.user_password)
        
        response = self.client.get(self.leaderboard_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/leaderboard.html')
        
        # Verify ranking listings order (highest XP first: student_5, student_4, student_3...)
        rankings = list(response.context['rankings'])
        self.assertEqual(len(rankings), 5)
        self.assertEqual(rankings[0].user.username, 'student_5') # 250 XP
        self.assertEqual(rankings[1].user.username, 'student_4') # 200 XP
        self.assertEqual(rankings[2].user.username, 'student_3') # 150 XP
        
        # Verify rank position calculations:
        # student_5 (250) -> rank 1
        # student_4 (200) -> rank 2
        # student_3 (150) -> rank 3
        self.assertEqual(response.context['user_rank'], 3)


class ProfileAndBadgesFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.profile_url = reverse('profile')
        self.login_url = reverse('login')
        
        # Create badges
        self.badge_first = Badge.objects.create(name='First Steps', description='First Correct', criteria_xp=10)
        self.badge_star = Badge.objects.create(name='Rising Star', description='Earn 100 XP', criteria_xp=100)
        self.badge_legend = Badge.objects.create(name='VIP Legend', description='Earn 1000 XP', criteria_xp=1000)
        
        self.user = User.objects.create_user(
            username='profilestudent',
            password=self.user_password,
            email='profile@tutorcross.com'
        )
        self.progress = UserProgress.objects.get(user=self.user)

    def test_profile_unauthenticated_redirect(self):
        # Unauthenticated users should be redirected to login
        response = self.client.get(self.profile_url)
        self.assertRedirects(response, f"{self.login_url}?next={self.profile_url}")

    def test_profile_load_and_badge_unlocks(self):
        # Set user XP to 150 (should unlock 'First Steps' and 'Rising Star', but NOT 'VIP Legend')
        self.progress.xp_points = 150
        self.progress.save()
        
        self.client.login(username='profilestudent', password=self.user_password)
        response = self.client.get(self.profile_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/profile.html')
        
        # Check that views auto-award badges
        progress_updated = UserProgress.objects.get(user=self.user)
        unlocked_badges = list(progress_updated.unlocked_badges.all())
        self.assertEqual(len(unlocked_badges), 2)
        self.assertIn(self.badge_first, unlocked_badges)
        self.assertIn(self.badge_star, unlocked_badges)
        self.assertNotIn(self.badge_legend, unlocked_badges)
        
        # Check context parameters
        self.assertEqual(response.context['completed_chapters_count'], 0)
        self.assertEqual(len(response.context['all_badges']), 3)
        self.assertEqual(response.context['unlocked_badge_ids'], {self.badge_first.id, self.badge_star.id})


class LessonFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.user = User.objects.create_user(
            username='lessonstudent',
            password=self.user_password,
            email='lesson@tutorcross.com'
        )
        
        self.subject = Subject.objects.create(title='Mathematics', description='Basic Math')
        self.chapter_with_content = Chapter.objects.create(
            subject=self.subject,
            title='Algebra',
            order_number=1,
            content='<p>Algebra lesson notes</p>'
        )
        self.chapter_no_content = Chapter.objects.create(
            subject=self.subject,
            title='Geometry',
            order_number=2
        )
        
        self.lesson_url = reverse('chapter_lesson', args=[self.chapter_with_content.id])
        self.empty_lesson_url = reverse('chapter_lesson', args=[self.chapter_no_content.id])
        self.login_url = reverse('login')

    def test_lesson_unauthenticated_redirect(self):
        # Unauthenticated users should be redirected to login
        response = self.client.get(self.lesson_url)
        self.assertRedirects(response, f"{self.login_url}?next={self.lesson_url}")

    def test_lesson_authenticated_render_content(self):
        self.client.login(username='lessonstudent', password=self.user_password)
        response = self.client.get(self.lesson_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/lesson.html')
        self.assertEqual(response.context['chapter'], self.chapter_with_content)
        self.assertContains(response, 'Algebra lesson notes')

    def test_lesson_empty_notes_alert(self):
        self.user.is_vip = True
        self.user.save()
        self.client.login(username='lessonstudent', password=self.user_password)
        response = self.client.get(self.empty_lesson_url)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Study Material Pending')



class StreakFlowTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='streakstudent', password='Password123!')
        self.progress = UserProgress.objects.get(user=self.user)
        self.today = timezone.localdate()

    def test_streak_first_login_today(self):
        # Initial call sets streak to 1, activity to today, and awards +5 XP
        updated, bonus = self.progress.update_streak()
        self.assertTrue(updated)
        self.assertEqual(bonus, 5)
        self.assertEqual(self.progress.streak_days, 1)
        self.assertEqual(self.progress.last_activity_date, self.today)
        self.assertEqual(self.progress.xp_points, 5)

    def test_streak_consecutive_days_increment(self):
        # Set last activity date to yesterday
        self.progress.streak_days = 2
        self.progress.last_activity_date = self.today - datetime.timedelta(days=1)
        self.progress.xp_points = 50
        self.progress.save()

        updated, bonus = self.progress.update_streak()
        self.assertTrue(updated)
        self.assertEqual(bonus, 5)
        self.assertEqual(self.progress.streak_days, 3)
        self.assertEqual(self.progress.last_activity_date, self.today)
        self.assertEqual(self.progress.xp_points, 55)

    def test_streak_missed_days_reset(self):
        # Set last activity date to 2 days ago (missed a day)
        self.progress.streak_days = 5
        self.progress.last_activity_date = self.today - datetime.timedelta(days=2)
        self.progress.xp_points = 100
        self.progress.save()

        updated, bonus = self.progress.update_streak()
        self.assertTrue(updated)
        self.assertEqual(bonus, 5)
        self.assertEqual(self.progress.streak_days, 1)  # resets to 1
        self.assertEqual(self.progress.last_activity_date, self.today)
        self.assertEqual(self.progress.xp_points, 105)

    def test_streak_same_day_no_duplicate(self):
        # Call update_streak twice on the same day
        self.progress.update_streak()
        self.assertEqual(self.progress.streak_days, 1)
        self.assertEqual(self.progress.xp_points, 5)

        # Second call today should make no changes
        updated, bonus = self.progress.update_streak()
        self.assertFalse(updated)
        self.assertEqual(bonus, 0)
        self.assertEqual(self.progress.streak_days, 1)
        self.assertEqual(self.progress.xp_points, 5)


class SearchFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.user = User.objects.create_user(username='searchstudent', password=self.user_password)
        self.dashboard_url = reverse('dashboard')

        # Create subjects and chapters
        self.subject1 = Subject.objects.create(title='Python Fundamentals', description='Learn basic syntax.')
        self.chapter1 = Chapter.objects.create(subject=self.subject1, title='Variables and Logic', order_number=1)

        self.subject2 = Subject.objects.create(title='Structured Queries', description='Database Normalization.')
        self.chapter2 = Chapter.objects.create(subject=self.subject2, title='Advanced SQL Normalization', order_number=1)

    def test_search_subject_match(self):
        self.client.login(username='searchstudent', password=self.user_password)
        
        # Search for keyword "Python" (should match subject1 title)
        response = self.client.get(self.dashboard_url, {'q': 'Python'})
        self.assertEqual(response.status_code, 200)
        subjects = list(response.context['subjects'])
        self.assertEqual(len(subjects), 1)
        self.assertEqual(subjects[0], self.subject1)

    def test_search_chapter_match(self):
        self.client.login(username='searchstudent', password=self.user_password)

        # Search for keyword "Logic" (should match chapter1 title -> matches subject1)
        response = self.client.get(self.dashboard_url, {'q': 'Logic'})
        self.assertEqual(response.status_code, 200)
        subjects = list(response.context['subjects'])
        self.assertEqual(len(subjects), 1)
        self.assertEqual(subjects[0], self.subject1)

    def test_search_no_results(self):
        self.client.login(username='searchstudent', password=self.user_password)

        # Search for keyword "nonsense" (should return empty results)
        response = self.client.get(self.dashboard_url, {'q': 'nonsense'})
        self.assertEqual(response.status_code, 200)
        subjects = list(response.context['subjects'])
        self.assertEqual(len(subjects), 0)
        self.assertContains(response, 'No Courses Match Your Search')


class AnalyticsFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.user = User.objects.create_user(
            username='analyticsstudent',
            password=self.user_password,
            email='analytics@tutorcross.com'
        )
        self.subject1 = Subject.objects.create(title='Python Fundamentals', description='Learn basic syntax.')
        self.chapter1 = Chapter.objects.create(subject=self.subject1, title='Variables', order_number=1)
        self.subject2 = Subject.objects.create(title='SQL Databases', description='Relational DBs')
        self.chapter2 = Chapter.objects.create(subject=self.subject2, title='Select queries', order_number=1)

    def test_quiz_grading_logs_quiz_attempt(self):
        self.client.login(username='analyticsstudent', password=self.user_password)
        
        # Verify no attempts initially
        self.assertEqual(QuizAttempt.objects.filter(user=self.user).count(), 0)
        
        # Create a question
        q = Question.objects.create(
            chapter=self.chapter1,
            text='Q1?',
            option_a='Correct',
            option_b='Wrong',
            option_c='Wrong',
            option_d='Wrong',
            correct_answer='A'
        )
        
        quiz_url = reverse('chapter_quiz', args=[self.chapter1.id])
        payload = {
            'question_ids': str(q.id),
            f'question_{q.id}': 'A'  # correct answer
        }
        
        response = self.client.post(quiz_url, payload)
        self.assertEqual(response.status_code, 200)
        
        # Check that a QuizAttempt was logged
        attempts = QuizAttempt.objects.filter(user=self.user)
        self.assertEqual(attempts.count(), 1)
        attempt = attempts.first()
        self.assertEqual(attempt.chapter, self.chapter1)
        self.assertEqual(attempt.score, 1)
        self.assertEqual(attempt.total_questions, 1)
        self.assertEqual(attempt.percentage, 100)

    def test_profile_analytics_aggregation(self):
        self.client.login(username='analyticsstudent', password=self.user_password)
        
        # Log attempts:
        # Attempt 1: Subject 1, 4/5 correct (80%)
        QuizAttempt.objects.create(
            user=self.user,
            chapter=self.chapter1,
            score=4,
            total_questions=5,
            percentage=80
        )
        # Attempt 2: Subject 2, 2/5 correct (40%)
        QuizAttempt.objects.create(
            user=self.user,
            chapter=self.chapter2,
            score=2,
            total_questions=5,
            percentage=40
        )

        profile_url = reverse('profile')
        response = self.client.get(profile_url)
        self.assertEqual(response.status_code, 200)
        
        # Aggregated stats:
        # Total quizzes = 2
        # Overall accuracy = (4+2)/(5+5) = 6/10 = 60%
        self.assertEqual(response.context['total_quizzes'], 2)
        self.assertEqual(response.context['overall_accuracy'], 60)
        
        # Subject breakdowns:
        # Subject 1 (Python): count = 1, accuracy = 4/5 = 80%
        # Subject 2 (SQL): count = 1, accuracy = 2/5 = 40%
        sub_stats = response.context['subject_stats']
        python_stats = next(s for s in sub_stats if s['subject'].title == 'Python Fundamentals')
        sql_stats = next(s for s in sub_stats if s['subject'].title == 'SQL Databases')
        
        self.assertEqual(python_stats['count'], 1)
        self.assertEqual(python_stats['accuracy'], 80)
        self.assertEqual(sql_stats['count'], 1)
        self.assertEqual(sql_stats['accuracy'], 40)


from django.core.files.uploadedfile import SimpleUploadedFile
from .models import TransactionReceipt

class TransactionReceiptFlowTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        self.student = User.objects.create_user(
            username='receiptstudent',
            password=self.user_password,
            email='student@tutorcross.com'
        )
        self.subject = Subject.objects.create(title='Maths', description='Algebra')
        self.chapter1 = Chapter.objects.create(subject=self.subject, title='Ch 1', order_number=1)
        self.chapter2 = Chapter.objects.create(subject=self.subject, title='Ch 2', order_number=2)
        
        self.chapter1_url = reverse('chapter_lesson', args=[self.chapter1.id])
        self.chapter2_url = reverse('chapter_lesson', args=[self.chapter2.id])
        self.submit_url = reverse('submit_payment')

    def test_chapter1_free_access(self):
        self.client.login(username='receiptstudent', password=self.user_password)
        response = self.client.get(self.chapter1_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/lesson.html')

    def test_chapter2_locked_by_default(self):
        self.client.login(username='receiptstudent', password=self.user_password)
        response = self.client.get(self.chapter2_url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'edu_app/locked_chapter.html')

    def test_submit_transaction_receipt(self):
        self.client.login(username='receiptstudent', password=self.user_password)
        screenshot = SimpleUploadedFile("slip.png", b"slip_content", content_type="image/png")
        response = self.client.post(self.submit_url, {
            'reference_number': 'TX-REF-9922',
            'amount': '12.50',
            'screenshot': screenshot
        })
        # Check redirect
        self.assertEqual(response.status_code, 302)
        # Check TransactionReceipt created
        receipt = TransactionReceipt.objects.filter(user=self.student).first()
        self.assertIsNotNone(receipt)
        self.assertEqual(receipt.reference_number, 'TX-REF-9922')
        self.assertEqual(receipt.amount, 12.50)
        self.assertEqual(receipt.approval_status, 'PENDING')
        self.assertFalse(self.student.is_vip)

    def test_approve_transaction_promotes_to_vip(self):
        screenshot = SimpleUploadedFile("slip.png", b"slip_content", content_type="image/png")
        receipt = TransactionReceipt.objects.create(
            user=self.student,
            reference_number='TX-REF-8833',
            amount=9.99,
            screenshot=screenshot,
            approval_status='PENDING'
        )
        self.assertFalse(self.student.is_vip)
        
        # Approve the receipt
        receipt.approval_status = 'APPROVED'
        receipt.save()
        
        # Refresh student
        self.student.refresh_from_db()
        self.assertTrue(self.student.is_vip)

    def test_api_submit_and_status(self):
        from rest_framework.authtoken.models import Token
        token = Token.objects.create(user=self.student)
        auth_headers = {'HTTP_AUTHORIZATION': 'Token ' + token.key}
        
        # Test GET subjects
        response = self.client.get(reverse('api_subjects_list'), **auth_headers)
        self.assertEqual(response.status_code, 200)
        
        # Test POST submit receipt
        screenshot = SimpleUploadedFile("receipt.jpg", b"receipt_content", content_type="image/jpeg")
        response = self.client.post(
            reverse('api_transaction_submit'), 
            {
                'reference_number': 'API-TX-100',
                'amount': '9.99',
                'screenshot': screenshot
            }, 
            **auth_headers
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['reference_number'], 'API-TX-100')
        
        # Test GET receipt status
        response = self.client.get(reverse('api_transaction_status'), **auth_headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['status'], 'PENDING')

    def test_api_upload_receipt_endpoint(self):
        from rest_framework.authtoken.models import Token
        token = Token.objects.create(user=self.student)
        auth_headers = {'HTTP_AUTHORIZATION': 'Token ' + token.key}
        
        screenshot = SimpleUploadedFile("receipt.png", b"receipt_content", content_type="image/png")
        response = self.client.post(
            reverse('api_receipt_upload'),
            {
                'reference_number': 'UPLOAD-REF-99',
                'amount': '15.00',
                'screenshot': screenshot
            },
            **auth_headers
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['reference_number'], 'UPLOAD-REF-99')
        self.assertEqual(response.data['amount'], '15.00')

    @patch('edu_app.ai_services.parse_exam_diagnostics')
    def test_api_exam_diagnostic_endpoint(self, mock_parse):
        from rest_framework.authtoken.models import Token
        token = Token.objects.create(user=self.student)
        auth_headers = {'HTTP_AUTHORIZATION': 'Token ' + token.key}
        
        mock_parse.return_value = {
            "remediation_plan": "Practice loops.",
            "weak_spots": [{"concept": "loops", "severity": "High", "explanation": "Failed quiz."}]
        }
        
        response = self.client.post(
            reverse('api_ai_diagnostic'),
            {'raw_syllabus_text': 'I fail loops in python'},
            content_type='application/json',
            **auth_headers
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['remediation_plan'], "Practice loops.")
        self.assertEqual(len(response.data['weak_spots']), 1)

    @patch('edu_app.ai_services.generate_socratic_response')
    def test_api_socratic_chat_endpoint(self, mock_socratic):
        from rest_framework.authtoken.models import Token
        token = Token.objects.create(user=self.student)
        auth_headers = {'HTTP_AUTHORIZATION': 'Token ' + token.key}
        
        mock_socratic.return_value = "Can you describe what a loop does?"
        
        response = self.client.post(
            reverse('api_ai_socratic_chat'),
            {
                'weak_concept': 'loops',
                'chat_history': [],
                'new_user_message': 'Tell me about loops'
            },
            content_type='application/json',
            **auth_headers
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['response'], "Can you describe what a loop does?")

    def test_api_admin_panel_operations(self):
        from rest_framework.authtoken.models import Token
        staff_user = User.objects.create_superuser(
            username='adminstaff',
            password=self.user_password,
            email='admin@tutorcross.com'
        )
        token = Token.objects.create(user=staff_user)
        admin_headers = {'HTTP_AUTHORIZATION': 'Token ' + token.key}
        
        screenshot = SimpleUploadedFile("slip.png", b"slip_content", content_type="image/png")
        receipt = TransactionReceipt.objects.create(
            user=self.student,
            reference_number='TX-REF-ADMIN',
            amount=9.99,
            screenshot=screenshot,
            approval_status='PENDING'
        )
        
        response = self.client.get(reverse('api_admin_receipts'), **admin_headers)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(len(response.data) > 0)
        
        response = self.client.post(
            reverse('api_admin_approve_receipt', args=[receipt.id]),
            **admin_headers
        )
        self.assertEqual(response.status_code, 200)
        receipt.refresh_from_db()
        self.assertEqual(receipt.approval_status, 'APPROVED')
        self.student.refresh_from_db()
        self.assertTrue(self.student.is_vip)

        response = self.client.post(
            reverse('api_admin_create_subject'),
            {'title': 'Admin Subject', 'description': 'Admin Desc'},
            content_type='application/json',
            **admin_headers
        )
        self.assertEqual(response.status_code, 201)
        sub_id = response.data['id']
        
        response = self.client.post(
            reverse('api_admin_create_chapter'),
            {
                'subject': sub_id,
                'title': 'Admin Chapter',
                'order_number': 2,
                'content': 'Test notes'
            },
            content_type='application/json',
            **admin_headers
        )
        self.assertEqual(response.status_code, 201)
        chap_id = response.data['id']

        response = self.client.post(
            reverse('api_admin_create_question'),
            {
                'chapter': chap_id,
                'text': 'Admin question?',
                'option_a': 'A',
                'option_b': 'B',
                'option_c': 'C',
                'option_d': 'D',
                'correct_answer': 'A',
                'explanation': 'Correct'
            },
            content_type='application/json',
            **admin_headers
        )
        self.assertEqual(response.status_code, 201)

    @patch('edu_app.ai_services.client.models.generate_content')
    def test_api_admin_generate_explanation(self, mock_generate):
        from rest_framework.authtoken.models import Token
        staff_user = User.objects.create_superuser(
            username='explanationadmin',
            password=self.user_password,
            email='admin@tutorcross.com'
        )
        token = Token.objects.create(user=staff_user)
        admin_headers = {'HTTP_AUTHORIZATION': 'Token ' + token.key}
        
        mock_response = MagicMock()
        mock_response.text = "This is a detailed explanation."
        mock_generate.return_value = mock_response

        response = self.client.post(
            reverse('api_admin_generate_explanation'),
            {
                'text': 'What is Python?',
                'option_a': 'Snake',
                'option_b': 'Language',
                'option_c': 'Car',
                'option_d': 'Food',
                'correct_answer': 'B'
            },
            content_type='application/json',
            **admin_headers
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['explanation'], "This is a detailed explanation.")


class AdminDashboardExclusiveCapabilitiesTests(TestCase):
    def setUp(self):
        from rest_framework.authtoken.models import Token
        self.user_password = 'Password123!'
        
        self.student = User.objects.create_user(
            username='analytics_student',
            password=self.user_password,
            email='student@tutorcross.com',
            age=19,
            school_name='MIT',
            grade_tier='Grade 12 Prep',
            gender='Female',
            discovery_channels=['YouTube']
        )
        
        self.admin = User.objects.create_superuser(
            username='analytics_admin',
            password=self.user_password,
            email='admin@tutorcross.com'
        )

        # Create a non-staff admin
        self.non_staff_admin = User.objects.create_user(
            username='non_staff_admin',
            password=self.user_password,
            email='nsadmin@tutorcross.com',
            role='admin'
        )
        
        self.student_token = Token.objects.create(user=self.student)
        self.admin_token = Token.objects.create(user=self.admin)
        self.ns_admin_token = Token.objects.create(user=self.non_staff_admin)
        
        self.student_headers = {'HTTP_AUTHORIZATION': 'Token ' + self.student_token.key}
        self.admin_headers = {'HTTP_AUTHORIZATION': 'Token ' + self.admin_token.key}
        self.ns_admin_headers = {'HTTP_AUTHORIZATION': 'Token ' + self.ns_admin_token.key}

    def test_admin_dashboard_consolidated_endpoint(self):
        # A student (non-admin) is blocked from accessing the consolidated admin dashboard
        response = self.client.get(reverse('api_admin_dashboard'), **self.student_headers)
        self.assertEqual(response.status_code, 403)

        # An admin (staff/superuser) can access
        response = self.client.get(reverse('api_admin_dashboard'), **self.admin_headers)
        self.assertEqual(response.status_code, 200)
        self.assertIn('total_users', response.data)
        self.assertIn('vip_users', response.data)
        self.assertIn('demographics', response.data)
        self.assertIn('receipts', response.data)
        self.assertIn('referral_partners', response.data)

        # A non-staff admin is also blocked under the strict is_staff / is_superuser check
        response = self.client.get(reverse('api_admin_dashboard'), **self.ns_admin_headers)
        self.assertEqual(response.status_code, 403)


    def test_referral_analytics_restricted_to_admin(self):
        # 1. Normal student is blocked
        response = self.client.get(reverse('api_admin_referral_analytics'), **self.student_headers)
        self.assertEqual(response.status_code, 403)
        
        # 2. Staff user is allowed
        response = self.client.get(reverse('api_admin_referral_analytics'), **self.admin_headers)
        self.assertEqual(response.status_code, 200)

        # 3. Non-staff user with role='admin' is allowed
        response = self.client.get(reverse('api_admin_referral_analytics'), **self.ns_admin_headers)
        self.assertEqual(response.status_code, 200)

    def test_referral_partner_creation_and_analytics(self):
        response = self.client.post(
            reverse('api_admin_referral_analytics'),
            {'name': 'Influencer Alpha', 'referral_code': 'ALPHA1'},
            content_type='application/json',
            **self.admin_headers
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['referral_code'], 'ALPHA1')
        
        response = self.client.post(
            reverse('api_register_manual'),
            {
                'username': 'referred_student',
                'password': 'Password123!',
                'first_name': 'Referred Student',
                'age': 18,
                'school_name': 'High School',
                'grade_tier': 'Grade 12 Prep',
                'referred_by_code': 'ALPHA1'
            },
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        
        response = self.client.get(reverse('api_admin_referral_analytics'), **self.admin_headers)
        self.assertEqual(response.status_code, 200)
        partners_data = response.data['partners']
        alpha_partner = next(p for p in partners_data if p['referral_code'] == 'ALPHA1')
        self.assertEqual(alpha_partner['total_signups'], 1)
        self.assertEqual(alpha_partner['categories']['Grade 12 Prep'], 1)

    def test_demographics_analytics(self):
        response = self.client.get(reverse('api_admin_demographics_analytics'), **self.admin_headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['total_users'], 2)
        self.assertEqual(response.data['vip_users'], 0)
        
        # Check Grade distribution maps Grade 12 correctly
        grade_dist = response.data['grade_distribution']
        grade_12_data = next(g for g in grade_dist if g['name'] == 'Grade 12')
        self.assertEqual(grade_12_data['count'], 2)

    def test_telegram_payment_simulation_and_approval(self):
        response = self.client.post(
            reverse('api_admin_simulate_telegram_payment'),
            {
                'username': 'analytics_student',
                'telegram_handle': '@student_tg',
                'amount': '19.99',
                'reference_number': 'TG-REF-999'
            },
            content_type='application/json',
            **self.admin_headers
        )
        self.assertEqual(response.status_code, 201)
        receipt_id = response.data['id']
        self.assertTrue(response.data['is_telegram'])
        self.assertEqual(response.data['telegram_handle'], '@student_tg')
        
        response = self.client.post(
            reverse('api_admin_approve_receipt', args=[receipt_id]),
            **self.admin_headers
        )
        self.assertEqual(response.status_code, 200)
        
        self.student.refresh_from_db()
        self.assertTrue(self.student.is_vip)


class ProductionTeamReferralAnalyticsTests(TestCase):
    def setUp(self):
        from rest_framework.authtoken.models import Token
        self.user_password = 'Password123!'
        
        self.partner = User.objects.create_user(
            username='partner_influencer',
            password=self.user_password,
            email='partner@tutorcross.com',
            role='production',
            referral_code='PARTNER99'
        )
        
        self.student = User.objects.create_user(
            username='student_test',
            password=self.user_password,
            email='student@tutorcross.com',
            age=18,
            school_name='High School',
            grade_tier='Grade 12 Prep',
            referred_by_code='PARTNER99',
            region='Central Valley'
        )
        
        self.partner_token = Token.objects.create(user=self.partner)
        self.student_token = Token.objects.create(user=self.student)
        
        self.partner_headers = {'HTTP_AUTHORIZATION': 'Token ' + self.partner_token.key}
        self.student_headers = {'HTTP_AUTHORIZATION': 'Token ' + self.student_token.key}

    def test_production_metrics_restricted_to_production_role(self):
        response = self.client.get(reverse('api_production_metrics'), **self.student_headers)
        self.assertEqual(response.status_code, 403)
        
        response = self.client.get(reverse('api_production_metrics'), **self.partner_headers)
        self.assertEqual(response.status_code, 200)

    def test_student_endpoints_restricted_to_students_or_admins(self):
        # Production partner is blocked from student learning syllabus view
        response = self.client.get(reverse('api_subjects_list'), **self.partner_headers)
        self.assertEqual(response.status_code, 403)
        
        # Regular student can access it
        response = self.client.get(reverse('api_subjects_list'), **self.student_headers)
        self.assertEqual(response.status_code, 200)

    def test_referral_click_tracking(self):
        response = self.client.post(
            reverse('api_referral_click'),
            {'referral_code': 'PARTNER99'},
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        
        self.partner.refresh_from_db()
        self.assertEqual(self.partner.referral_clicks, 1)

    def test_production_metrics_response_data(self):
        self.partner.referral_clicks = 2
        self.partner.save()
        
        response = self.client.get(reverse('api_production_metrics'), **self.partner_headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['referral_code'], 'PARTNER99')
        self.assertEqual(response.data['clicks'], 2)
        self.assertEqual(response.data['total_signups'], 1)
        self.assertEqual(response.data['conversion_rate'], 50)
        
        students = response.data['students']
        self.assertEqual(len(students), 1)
        self.assertEqual(students[0]['first_name'], 'student_test')
        self.assertEqual(students[0]['grade_tier'], 'Grade 12 Prep')
        self.assertEqual(students[0]['region'], 'Central Valley')
        self.assertEqual(students[0]['school_name'], 'High School')
        
        self.assertEqual(response.data['regions'][0]['name'], 'Central Valley')
        self.assertEqual(response.data['regions'][0]['count'], 1)


class StudentOnboardingReferralCaptureTests(TestCase):
    def setUp(self):
        self.user_password = 'Password123!'
        
        self.referrer = User.objects.create_user(
            username='referrer_bob',
            password=self.user_password,
            email='bob@tutorcross.com',
            role='production',
            referral_code='BOB_CODE'
        )

    def test_student_registration_demographics_capture(self):
        response = self.client.post(
            reverse('api_register_manual'),
            {
                'username': 'onboarded_student',
                'password': 'Password123!',
                'first_name': 'Jane Onboarded',
                'age': 20,
                'school_name': 'Stanford University',
                'grade_tier': 'University',
                'gender': 'Female',
                'discovery_channels': ['YouTube', 'TikTok'],
                'referred_by_code': 'BOB_CODE',
                'telegram_handle': '@jane_onboarded',
                'region': 'Northern California'
            },
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        
        student = User.objects.get(username='onboarded_student')
        self.assertEqual(student.first_name, 'Jane Onboarded')
        self.assertEqual(student.age, 20)
        self.assertEqual(student.school_name, 'Stanford University')
        self.assertEqual(student.grade_tier, 'University')
        self.assertEqual(student.gender, 'Female')
        self.assertEqual(student.discovery_channels, ['YouTube', 'TikTok'])
        self.assertEqual(student.referred_by_code, 'BOB_CODE')
        self.assertEqual(student.telegram_handle, '@jane_onboarded')
        self.assertEqual(student.region, 'Northern California')
        
        self.assertTrue(student.referral_code.startswith('TC-ONBOARDED_STUDENT-') or student.referral_code != '')


class ProductionDeploymentHealthCheckTests(TestCase):
    def test_health_check_endpoint(self):
        response = self.client.get('/health/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], 'healthy')
        self.assertEqual(response.json()['database'], 'available')



