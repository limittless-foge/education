import logging
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import AuthenticationForm
from django.contrib import messages
from django.db.models import Q, Count
from .models import Subject, Chapter, Question, UserProgress, Badge, QuizAttempt, ReferralPartner, CustomUser
from .forms import StudentCreationForm

logger = logging.getLogger('edu_app')

def check_and_award_badges(progress):
    # Fetch all badges that student meets criteria for but hasn't unlocked yet
    eligible_badges = Badge.objects.filter(criteria_xp__lte=progress.xp_points).exclude(id__in=progress.unlocked_badges.all())
    if eligible_badges.exists():
        progress.unlocked_badges.add(*eligible_badges)

def register_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
        
    if request.method == 'POST':
        form = StudentCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, "Account created successfully! Welcome to TutorCross.")
            return redirect('dashboard')
        else:
            messages.error(request, "Please correct the errors below.")
    else:
        form = StudentCreationForm()
        
    return render(request, 'edu_app/register.html', {'form': form})

def user_login_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
        
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            username = form.cleaned_data.get('username')
            password = form.cleaned_data.get('password')
            user = authenticate(username=username, password=password)
            if user is not None:
                login(request, user)
                messages.success(request, f"Welcome back, {user.username}!")
                return redirect('dashboard')
            else:
                messages.error(request, "Invalid username or password.")
        else:
            messages.error(request, "Invalid username or password.")
    else:
        form = AuthenticationForm()
        
    return render(request, 'edu_app/login.html', {'form': form})

@login_required
def dashboard_view(request):
    q = request.GET.get('q', '').strip()
    subjects = Subject.objects.prefetch_related('chapters')
    
    # Apply keyword filtering if search term exists
    if q:
        subjects = subjects.filter(
            Q(title__icontains=q) | 
            Q(description__icontains=q) | 
            Q(chapters__title__icontains=q)
        ).distinct()
        
    progress, _ = UserProgress.objects.get_or_create(user=request.user)
    
    # Evaluate daily streak updates
    streak_updated, xp_bonus = progress.update_streak()
    if streak_updated:
        messages.success(request, f"Daily Streak Active! Day {progress.streak_days} 🔥 (+{xp_bonus} XP daily bonus!)")
        
    completed_chapter_ids = set(progress.completed_chapters.values_list('id', flat=True))
    
    context = {
        'subjects': subjects,
        'user': request.user,
        'progress': progress,
        'completed_chapter_ids': completed_chapter_ids,
        'q': q
    }
    return render(request, 'edu_app/dashboard.html', context)

@login_required
def subject_detail_view(request, subject_id):
    subject = get_object_or_404(Subject, id=subject_id)
    chapters = subject.chapters.all().order_by('order_number')
    progress, _ = UserProgress.objects.get_or_create(user=request.user)
    completed_chapter_ids = set(progress.completed_chapters.values_list('id', flat=True))
    
    context = {
        'subject': subject,
        'chapters': chapters,
        'user': request.user,
        'completed_chapter_ids': completed_chapter_ids
    }
    return render(request, 'edu_app/subject_detail.html', context)

def check_chapter_locked(user, chapter):
    # Free trial for Chapter 1
    if chapter.order_number == 1:
        return False
    # Check if user has VIP status
    if user.is_vip:
        return False
    # Check if there is an approved transaction receipt
    from .models import TransactionReceipt
    if TransactionReceipt.objects.filter(user=user, approval_status='APPROVED').exists():
        return False
    return True

@login_required
def chapter_lesson_view(request, chapter_id):
    chapter = get_object_or_404(Chapter, id=chapter_id)
    if check_chapter_locked(request.user, chapter):
        from .models import TransactionReceipt
        pending_payment = TransactionReceipt.objects.filter(user=request.user, approval_status='PENDING').first()
        rejected_payment = TransactionReceipt.objects.filter(user=request.user, approval_status='REJECTED').first()
        context = {
            'chapter': chapter,
            'user': request.user,
            'pending_payment': pending_payment,
            'rejected_payment': rejected_payment,
        }
        return render(request, 'edu_app/locked_chapter.html', context)

    context = {
        'chapter': chapter,
        'user': request.user
    }
    return render(request, 'edu_app/lesson.html', context)

@login_required
def chapter_detail_view(request, chapter_id):
    return chapter_lesson_view(request, chapter_id)

@login_required
def chapter_quiz_view(request, chapter_id):
    chapter = get_object_or_404(Chapter, id=chapter_id)
    if check_chapter_locked(request.user, chapter):
        messages.error(request, "This quiz is locked because the chapter is locked. Please submit payment verification.")
        return redirect('chapter_lesson', chapter_id=chapter.id)

    progress, _ = UserProgress.objects.get_or_create(user=request.user)
    
    if request.method == 'POST':
        question_ids_str = request.POST.get('question_ids', '')
        question_ids = [int(qid) for qid in question_ids_str.split(',') if qid.isdigit()]
        questions = Question.objects.filter(id__in=question_ids, chapter=chapter)
        
        score = 0
        results = []
        for question in questions:
            user_answer = request.POST.get(f'question_{question.id}', '').upper()
            is_correct = user_answer == question.correct_answer.upper()
            if is_correct:
                score += 1
            
            results.append({
                'question': question,
                'user_answer': user_answer,
                'correct_answer': question.correct_answer,
                'is_correct': is_correct,
            })
            
        percentage = int((score / len(questions)) * 100) if questions else 0
        
        # Log QuizAttempt history record
        QuizAttempt.objects.create(
            user=request.user,
            chapter=chapter,
            score=score,
            total_questions=len(questions),
            percentage=percentage
        )
        
        # Gamification: Reward 10 XP per correct answer
        xp_earned = score * 10
        leveled_up = progress.add_xp(xp_earned)
        
        # Check and award badges
        check_and_award_badges(progress)
        
        # Mark chapter as completed if passing score (>= 60%) is met
        passed = percentage >= 60
        if passed:
            progress.completed_chapters.add(chapter)
            
        context = {
            'chapter': chapter,
            'results': results,
            'score': score,
            'total_questions': len(questions),
            'submitted': True,
            'percentage': percentage,
            'xp_earned': xp_earned,
            'total_xp': progress.xp_points,
            'level': progress.level,
            'leveled_up': leveled_up,
            'passed': passed
        }
        return render(request, 'edu_app/quiz.html', context)
        
    else:
        questions = list(chapter.questions.order_by('?')[:10])
        question_ids_str = ",".join(str(q.id) for q in questions)
        
        context = {
            'chapter': chapter,
            'questions': questions,
            'question_ids': question_ids_str,
            'submitted': False
        }
        return render(request, 'edu_app/quiz.html', context)

@login_required
def leaderboard_view(request):
    rankings = UserProgress.objects.select_related('user').all().order_by('-xp_points', 'user__username')[:10]
    user_progress, _ = UserProgress.objects.get_or_create(user=request.user)
    user_rank = UserProgress.objects.filter(xp_points__gt=user_progress.xp_points).count() + 1
    
    context = {
        'rankings': rankings,
        'user_progress': user_progress,
        'user_rank': user_rank
    }
    return render(request, 'edu_app/leaderboard.html', context)

@login_required
def profile_view(request):
    progress, _ = UserProgress.objects.get_or_create(user=request.user)
    
    # Verify/award eligible badges upon viewing profile
    check_and_award_badges(progress)
    
    # Query all achievements ordered by XP criteria
    all_badges = Badge.objects.all().order_by('criteria_xp')
    unlocked_badge_ids = set(progress.unlocked_badges.values_list('id', flat=True))
    
    # Dynamic rank computation
    user_rank = UserProgress.objects.filter(xp_points__gt=progress.xp_points).count() + 1
    
    # Performance analytics aggregation queries
    attempts = QuizAttempt.objects.filter(user=request.user)
    total_quizzes = attempts.count()
    
    total_correct = sum(a.score for a in attempts)
    total_questions_answered = sum(a.total_questions for a in attempts)
    overall_accuracy = int((total_correct / total_questions_answered) * 100) if total_questions_answered else 0
    
    # Subject breakdown stats
    subject_stats = []
    for subject in Subject.objects.all():
        sub_attempts = attempts.filter(chapter__subject=subject)
        sub_count = sub_attempts.count()
        sub_correct = sum(a.score for a in sub_attempts)
        sub_questions = sum(a.total_questions for a in sub_attempts)
        sub_accuracy = int((sub_correct / sub_questions) * 100) if sub_questions else 0
        
        subject_stats.append({
            'subject': subject,
            'count': sub_count,
            'accuracy': sub_accuracy
        })
    
    context = {
        'user': request.user,
        'progress': progress,
        'all_badges': all_badges,
        'unlocked_badge_ids': unlocked_badge_ids,
        'user_rank': user_rank,
        'completed_chapters_count': progress.completed_chapters.count(),
        
        # Analytics metrics
        'total_quizzes': total_quizzes,
        'overall_accuracy': overall_accuracy,
        'subject_stats': subject_stats
    }
    return render(request, 'edu_app/profile.html', context)

def user_logout_view(request):
    logout(request)
    messages.info(request, "You have successfully logged out.")
    return redirect('login')

@login_required
def submit_payment_view(request):
    if request.method == 'POST':
        reference_number = request.POST.get('reference_number', '').strip()
        amount_str = request.POST.get('amount', '0.00').strip()
        screenshot = request.FILES.get('screenshot')
        
        try:
            amount = float(amount_str)
        except ValueError:
            amount = 0.00
            
        if not reference_number or not screenshot:
            messages.error(request, "Please fill in all transaction details and upload a screenshot.")
            referer = request.META.get('HTTP_REFERER', 'dashboard')
            return redirect(referer)
            
        from .models import TransactionReceipt
        # Check for existing pending request
        if TransactionReceipt.objects.filter(user=request.user, approval_status='PENDING').exists():
            messages.warning(request, "You already have a pending verification request. Please wait.")
            referer = request.META.get('HTTP_REFERER', 'dashboard')
            return redirect(referer)

        TransactionReceipt.objects.create(
            user=request.user,
            amount=amount,
            reference_number=reference_number,
            screenshot=screenshot,
            approval_status='PENDING'
        )
        
        messages.success(request, "Your transaction receipt has been submitted successfully! We will review and activate your account shortly.")
        referer = request.META.get('HTTP_REFERER', 'dashboard')
        return redirect(referer)
        
    return redirect('dashboard')


# ==========================================
# REST API VIEWS FOR REACT FRONTEND
# ==========================================
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from .serializers import SubjectSerializer, ChapterSerializer, TransactionReceiptSerializer, QuestionSerializer, AdminChapterSerializer, AdminQuestionSerializer
from .models import TransactionReceipt

class IsStudentUserOrAdmin(permissions.BasePermission):
    """
    Allows access only to students and admins.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == 'student' or request.user.role == 'admin' or request.user.is_staff)
        )

class SubjectListAPIView(generics.ListAPIView):
    queryset = Subject.objects.prefetch_related('chapters')
    serializer_class = SubjectSerializer
    permission_classes = [IsStudentUserOrAdmin]

class SubjectDetailAPIView(generics.RetrieveAPIView):
    queryset = Subject.objects.prefetch_related('chapters')
    serializer_class = SubjectSerializer
    permission_classes = [IsStudentUserOrAdmin]

class ChapterDetailAPIView(generics.RetrieveAPIView):
    queryset = Chapter.objects.all()
    serializer_class = ChapterSerializer
    permission_classes = [IsStudentUserOrAdmin]

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        data = serializer.data
        if data['locked']:
            return Response({
                'locked': True,
                'message': 'This chapter is locked. Please submit transaction verification.'
            }, status=status.HTTP_403_FORBIDDEN)
        return Response(data)

class TransactionReceiptSubmitAPIView(APIView):
    permission_classes = [IsStudentUserOrAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, *args, **kwargs):
        reference_number = request.data.get('reference_number', '').strip()
        amount_str = request.data.get('amount', '0.00').strip()
        screenshot = request.FILES.get('screenshot')

        try:
            amount = float(amount_str)
        except ValueError:
            amount = 0.00

        if not reference_number or not screenshot:
            return Response({
                'error': 'Both reference_number and screenshot are required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if they already have a pending request
        existing_pending = TransactionReceipt.objects.filter(user=request.user, approval_status='PENDING').exists()
        if existing_pending:
            return Response({
                'error': 'You already have a pending transaction verification request.'
            }, status=status.HTTP_400_BAD_REQUEST)

        receipt = TransactionReceipt.objects.create(
            user=request.user,
            amount=amount,
            reference_number=reference_number,
            screenshot=screenshot,
            approval_status='PENDING'
        )

        serializer = TransactionReceiptSerializer(receipt)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class TransactionReceiptStatusAPIView(APIView):
    permission_classes = [IsStudentUserOrAdmin]

    def get(self, request, *args, **kwargs):
        receipt = TransactionReceipt.objects.filter(user=request.user).order_by('-created_at').first()
        if not receipt:
            return Response({'status': 'NONE', 'message': 'No transaction receipt found.'})
        
        serializer = TransactionReceiptSerializer(receipt)
        return Response({
            'status': receipt.approval_status,
            'details': serializer.data
        })

class UserProfileAPIView(APIView):
    permission_classes = [IsStudentUserOrAdmin]

    def get(self, request):
        from authentication.serializers import UserSerializer
        return Response({
            'user': UserSerializer(request.user).data,
            'xp': getattr(request.user, 'progress', None).xp_points if hasattr(request.user, 'progress') else 0,
            'level': getattr(request.user, 'progress', None).level if hasattr(request.user, 'progress') else 1,
            'streak': getattr(request.user, 'progress', None).streak_days if hasattr(request.user, 'progress') else 0,
        })

class ReceiptUploadView(APIView):
    permission_classes = [IsStudentUserOrAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, *args, **kwargs):
        reference_number = request.data.get('reference_number', '').strip()
        amount_str = request.data.get('amount', '0.00').strip()
        screenshot = request.FILES.get('screenshot')

        try:
            amount = float(amount_str)
        except ValueError:
            amount = 0.00

        if not reference_number or not screenshot:
            return Response({
                'error': 'Both reference_number and screenshot are required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if they already have a pending request
        existing_pending = TransactionReceipt.objects.filter(user=request.user, approval_status='PENDING').exists()
        if existing_pending:
            return Response({
                'error': 'You already have a pending transaction verification request.'
            }, status=status.HTTP_400_BAD_REQUEST)

        receipt = TransactionReceipt.objects.create(
            user=request.user,
            amount=amount,
            reference_number=reference_number,
            screenshot=screenshot,
            approval_status='PENDING'
        )

        serializer = TransactionReceiptSerializer(receipt)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class ChapterQuizAPIView(APIView):
    permission_classes = [IsStudentUserOrAdmin]

    def get(self, request, chapter_id):
        chapter = get_object_or_404(Chapter, id=chapter_id)
        if check_chapter_locked(request.user, chapter):
            return Response({
                'error': 'This chapter is locked. Please unlock to take the quiz.'
            }, status=status.HTTP_403_FORBIDDEN)

        # Pull random questions (limit to 10)
        questions = chapter.questions.order_by('?')[:10]
        serializer = QuestionSerializer(questions, many=True)
        return Response(serializer.data)

    def post(self, request, chapter_id):
        chapter = get_object_or_404(Chapter, id=chapter_id)
        if check_chapter_locked(request.user, chapter):
            return Response({
                'error': 'This chapter is locked. Please unlock to take the quiz.'
            }, status=status.HTTP_403_FORBIDDEN)

        # Expect request.data in format: {"answers": {"12": "A", "15": "C"}}
        answers = request.data.get('answers', {})
        question_ids = []
        for qid in answers.keys():
            if qid.isdigit():
                question_ids.append(int(qid))
        questions = Question.objects.filter(id__in=question_ids, chapter=chapter)

        score = 0
        results = []
        for question in questions:
            user_ans = answers.get(str(question.id), '').upper()
            correct_ans = question.correct_answer.upper()
            is_correct = user_ans == correct_ans
            if is_correct:
                score += 1

            results.append({
                'question_id': question.id,
                'question_text': question.text,
                'user_answer': user_ans,
                'correct_answer': correct_ans,
                'is_correct': is_correct,
                'explanation': question.explanation
            })

        total_questions = len(questions)
        percentage = int((score / total_questions) * 100) if total_questions else 0
        passed = percentage >= 60

        # Save attempt
        QuizAttempt.objects.create(
            user=request.user,
            chapter=chapter,
            score=score,
            total_questions=total_questions,
            percentage=percentage
        )

        progress, _ = UserProgress.objects.get_or_create(user=request.user)

        # Gamification
        xp_earned = score * 10
        leveled_up = progress.add_xp(xp_earned)
        check_and_award_badges(progress)

        if passed:
            progress.completed_chapters.add(chapter)

        return Response({
            'score': score,
            'total_questions': total_questions,
            'percentage': percentage,
            'passed': passed,
            'xp_earned': xp_earned,
            'leveled_up': leveled_up,
            'results': results
        })

class ExamDiagnosticView(APIView):
    permission_classes = [IsStudentUserOrAdmin]

    def post(self, request, *args, **kwargs):
        raw_syllabus_text = request.data.get('raw_syllabus_text', '').strip()
        if not raw_syllabus_text:
            return Response({
                'error': 'raw_syllabus_text is required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from .ai_services import parse_exam_diagnostics
            report = parse_exam_diagnostics(raw_syllabus_text)
            return Response(report)
        except Exception as exc:
            logger.error("ExamDiagnosticView unhandled exception: %s", exc, exc_info=True)
            return Response(
                {'error': 'An unexpected error occurred while processing the diagnostic request.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class SocraticChatView(APIView):
    permission_classes = [IsStudentUserOrAdmin]

    def post(self, request, *args, **kwargs):
        weak_concept = request.data.get('weak_concept', '').strip()
        chat_history = request.data.get('chat_history', [])
        new_user_message = request.data.get('new_user_message', '').strip()

        if not weak_concept or not new_user_message:
            return Response({
                'error': 'Both weak_concept and new_user_message are required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from .ai_services import generate_socratic_response
            response_text = generate_socratic_response(weak_concept, chat_history, new_user_message)
            return Response({'response': response_text})
        except Exception as exc:
            logger.error("SocraticChatView unhandled exception: %s", exc, exc_info=True)
            return Response(
                {'error': 'An unexpected error occurred in the AI tutor. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class IsAdminUserOrStaff(permissions.BasePermission):
    """
    Allows access only to admin users (staff or role='admin').
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.is_staff or getattr(request.user, 'role', '') == 'admin')
        )

class AdminReceiptListAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def get(self, request):
        receipts = TransactionReceipt.objects.all().order_by('-created_at')
        serializer = TransactionReceiptSerializer(receipts, many=True)
        return Response(serializer.data)

class AdminReceiptApproveAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def post(self, request, pk):
        receipt = get_object_or_404(TransactionReceipt, id=pk)
        receipt.approval_status = 'APPROVED'
        receipt.save()
        return Response({'message': 'Receipt approved successfully, student promoted to VIP.'})

class AdminReceiptRejectAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def post(self, request, pk):
        receipt = get_object_or_404(TransactionReceipt, id=pk)
        receipt.approval_status = 'REJECTED'
        receipt.save()
        return Response({'message': 'Receipt rejected successfully.'})

class AdminSubjectCreateAPIView(generics.CreateAPIView):
    queryset = Subject.objects.all()
    serializer_class = SubjectSerializer
    permission_classes = [IsAdminUserOrStaff]

class AdminChapterCreateAPIView(generics.CreateAPIView):
    queryset = Chapter.objects.all()
    serializer_class = AdminChapterSerializer
    permission_classes = [IsAdminUserOrStaff]

class AdminQuestionCreateAPIView(generics.CreateAPIView):
    queryset = Question.objects.all()
    serializer_class = AdminQuestionSerializer
    permission_classes = [IsAdminUserOrStaff]

class AdminGenerateExplanationAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def post(self, request):
        question_text = request.data.get('text', '').strip()
        option_a = request.data.get('option_a', '').strip()
        option_b = request.data.get('option_b', '').strip()
        option_c = request.data.get('option_c', '').strip()
        option_d = request.data.get('option_d', '').strip()
        correct_answer = request.data.get('correct_answer', '').strip()

        if not question_text or not correct_answer:
            return Response({
                'error': 'Both question text and correct answer are required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        prompt = (
            f"You are an expert educational tutor. Write a detailed, clear explanation of why option {correct_answer} "
            f"is the correct answer for the following question, and briefly why other choices are incorrect:\n\n"
            f"Question: {question_text}\n"
            f"Option A: {option_a}\n"
            f"Option B: {option_b}\n"
            f"Option C: {option_c}\n"
            f"Option D: {option_d}\n\n"
            f"Make it encouraging and educational."
        )

        try:
            from .ai_services import get_genai_client
            client = get_genai_client()
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt
            )
            explanation_text = response.text.strip()
            return Response({'explanation': explanation_text})
        except RuntimeError as exc:
            logger.warning("AdminGenerateExplanationAPIView: Gemini unavailable — %s", exc)
            return Response(
                {'error': f'AI service unavailable: {exc}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except Exception as exc:
            logger.error("AdminGenerateExplanationAPIView: Unexpected error — %s", exc, exc_info=True)
            return Response(
                {'error': f'Failed to generate explanation with AI: {str(exc)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

from django.http import JsonResponse
from django.db import connections

def health_check_view(request):
    health = {"status": "healthy", "database": "up"}
    try:
        connections['default'].cursor()
    except Exception as e:
        health["status"] = "unhealthy"
        health["database"] = f"down: {str(e)}"
    
    status_code = 200 if health["status"] == "healthy" else 500
    return JsonResponse(health, status=status_code)


class AdminReferralAnalyticsAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def get(self, request):
        partners = ReferralPartner.objects.all().order_by('-created_at')
        partners_data = []
        for partner in partners:
            referred_users = CustomUser.objects.filter(referred_by_code=partner.referral_code)
            category_counts = referred_users.values('grade_tier').annotate(count=Count('id'))
            category_map = {item['grade_tier']: item['count'] for item in category_counts}
            
            total_signups = referred_users.count()
            partners_data.append({
                'id': partner.id,
                'name': partner.name,
                'referral_code': partner.referral_code,
                'created_at': partner.created_at,
                'total_signups': total_signups,
                'categories': {
                    'Grade 12 Prep': category_map.get('Grade 12 Prep', 0) + category_map.get('Grade 12', 0),
                    'University': category_map.get('University', 0) + category_map.get('Freshman', 0),
                    'Prep 11': category_map.get('Prep 11', 0),
                    'Remedial': category_map.get('Remedial', 0),
                }
            })

        # Get stats for students who also referred others (referral code starts with TC-)
        referred_by_codes_in_use = CustomUser.objects.exclude(referred_by_code__isnull=True).exclude(referred_by_code='').values_list('referred_by_code', flat=True)
        student_referrers = CustomUser.objects.filter(referral_code__in=referred_by_codes_in_use)
        
        students_data = []
        for student in student_referrers:
            referred_users = CustomUser.objects.filter(referred_by_code=student.referral_code)
            category_counts = referred_users.values('grade_tier').annotate(count=Count('id'))
            category_map = {item['grade_tier']: item['count'] for item in category_counts}
            
            total_signups = referred_users.count()
            students_data.append({
                'id': student.id,
                'name': f"{student.first_name or student.username} (Student)",
                'referral_code': student.referral_code,
                'created_at': student.date_joined,
                'total_signups': total_signups,
                'categories': {
                    'Grade 12 Prep': category_map.get('Grade 12 Prep', 0) + category_map.get('Grade 12', 0),
                    'University': category_map.get('University', 0) + category_map.get('Freshman', 0),
                    'Prep 11': category_map.get('Prep 11', 0),
                    'Remedial': category_map.get('Remedial', 0),
                }
            })

        return Response({
            'partners': partners_data,
            'students': students_data
        })

    def post(self, request):
        name = request.data.get('name', '').strip()
        referral_code = request.data.get('referral_code', '').strip().upper()

        if not name:
            return Response({'error': 'Partner name is required.'}, status=status.HTTP_400_BAD_REQUEST)

        if not referral_code:
            import uuid
            referral_code = f"PARTNER-{str(uuid.uuid4())[:6].upper()}"

        if ReferralPartner.objects.filter(referral_code=referral_code).exists() or CustomUser.objects.filter(referral_code=referral_code).exists():
            return Response({'error': f'Referral code "{referral_code}" already exists.'}, status=status.HTTP_400_BAD_REQUEST)

        partner = ReferralPartner.objects.create(name=name, referral_code=referral_code)
        return Response({
            'id': partner.id,
            'name': partner.name,
            'referral_code': partner.referral_code,
            'created_at': partner.created_at,
            'total_signups': 0,
            'categories': {
                'Grade 12 Prep': 0,
                'University': 0,
                'Prep 11': 0,
                'Remedial': 0,
            }
        }, status=status.HTTP_201_CREATED)


class AdminDemographicsAnalyticsAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def get(self, request):
        try:
            return self._get_data(request)
        except Exception as exc:
            logger.error("AdminDemographicsAnalyticsAPIView error: %s", exc, exc_info=True)
            return Response(
                {'error': 'Failed to load demographics data. Database may be temporarily unavailable.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def _get_data(self, request):
        total_users = CustomUser.objects.filter(is_staff=False).count()
        vip_users = CustomUser.objects.filter(is_staff=False, is_vip=True).count()
        free_users = total_users - vip_users

        # 1. Grade Tier distribution
        grade_tiers = [
            ('Grade 12', Q(grade_tier__icontains='Grade 12')),
            ('Freshman', Q(grade_tier__icontains='Freshman') | Q(grade_tier__icontains='University')),
            ('Prep 11', Q(grade_tier__icontains='11')),
            ('Remedial', Q(grade_tier__icontains='Remedial')),
        ]
        grade_dist = []
        for name, q_filter in grade_tiers:
            count = CustomUser.objects.filter(is_staff=False).filter(q_filter).count()
            pct = int((count / total_users) * 100) if total_users > 0 else 0
            grade_dist.append({'name': name, 'count': count, 'percentage': pct})

        # 2. Gender distribution
        genders = ['Male', 'Female', 'Other']
        gender_dist = []
        for g in genders:
            count = CustomUser.objects.filter(is_staff=False, gender=g).count()
            pct = int((count / total_users) * 100) if total_users > 0 else 0
            gender_dist.append({'name': g, 'count': count, 'percentage': pct})

        # 3. Discovery channel distribution
        channel_counts = {}
        all_users = CustomUser.objects.filter(is_staff=False)
        for u in all_users:
            channels = u.discovery_channels
            if isinstance(channels, list):
                for ch in channels:
                    channel_counts[ch] = channel_counts.get(ch, 0) + 1
            elif isinstance(channels, str):
                channel_counts[channels] = channel_counts.get(channels, 0) + 1
                
        discovery_dist = []
        for ch, count in channel_counts.items():
            pct = int((count / total_users) * 100) if total_users > 0 else 0
            discovery_dist.append({'name': ch, 'count': count, 'percentage': pct})
        discovery_dist = sorted(discovery_dist, key=lambda x: x['count'], reverse=True)

        # 4. Age distribution
        age_counts = all_users.exclude(age__isnull=True).values('age').annotate(count=Count('age')).order_by('age')
        age_dist = [{'age': item['age'], 'count': item['count']} for item in age_counts]

        # 5. Region distribution
        region_counts = all_users.exclude(region__isnull=True).exclude(region='').values('region').annotate(count=Count('id')).order_by('-count')[:10]
        region_dist = []
        for item in region_counts:
            pct = int((item['count'] / total_users) * 100) if total_users > 0 else 0
            region_dist.append({'name': item['region'], 'count': item['count'], 'percentage': pct})

        # 6. Institution (school_name) distribution
        school_counts = all_users.exclude(school_name__isnull=True).exclude(school_name='').values('school_name').annotate(count=Count('id')).order_by('-count')[:10]
        school_dist = []
        for item in school_counts:
            pct = int((item['count'] / total_users) * 100) if total_users > 0 else 0
            school_dist.append({'name': item['school_name'], 'count': item['count'], 'percentage': pct})

        return Response({
            'total_users': total_users,
            'vip_users': vip_users,
            'free_users': free_users,
            'grade_distribution': grade_dist,
            'gender_distribution': gender_dist,
            'discovery_distribution': discovery_dist,
            'age_distribution': age_dist,
            'region_distribution': region_dist,
            'institution_distribution': school_dist
        })


class AdminSimulateTelegramPaymentAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def post(self, request):
        username = request.data.get('username', '').strip()
        telegram_handle = request.data.get('telegram_handle', '').strip()
        amount_str = request.data.get('amount', '0.00').strip()
        reference_number = request.data.get('reference_number', '').strip()

        if not username:
            return Response({'error': 'Username is required.'}, status=status.HTTP_400_BAD_REQUEST)

        user = CustomUser.objects.filter(username=username).first()
        if not user:
            return Response({'error': f'User with username "{username}" does not exist.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            amount = float(amount_str)
        except ValueError:
            amount = 0.00

        if not reference_number:
            import random
            reference_number = f"TG-REF-{random.randint(100000, 999999)}"

        if not telegram_handle:
            telegram_handle = f"@{user.username}_tg"

        if TransactionReceipt.objects.filter(user=user, approval_status='PENDING').exists():
            return Response({'error': 'This student already has a pending payment verification request.'}, status=status.HTTP_400_BAD_REQUEST)

        # Set user's telegram handle if not already set
        if not user.telegram_handle:
            user.telegram_handle = telegram_handle
            user.save(update_fields=['telegram_handle'])

        receipt = TransactionReceipt.objects.create(
            user=user,
            amount=amount,
            reference_number=reference_number,
            approval_status='PENDING',
            is_telegram=True,
            telegram_handle=telegram_handle
        )

        serializer = TransactionReceiptSerializer(receipt)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class IsProductionUser(permissions.BasePermission):
    """
    Allows access to production users and admins.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == 'production' or request.user.role == 'admin' or request.user.is_staff)
        )


class ProductionMetricsAPIView(APIView):
    permission_classes = [IsProductionUser]

    def get(self, request):
        user = request.user
        referral_code = getattr(user, 'referral_code', '')

        referred_students = CustomUser.objects.filter(referred_by_code=referral_code, is_staff=False).order_by('-date_joined')
        total_signups = referred_students.count()
        clicks = getattr(user, 'referral_clicks', 0)
        conversion_rate = int((total_signups / clicks) * 100) if clicks > 0 else 0

        students_list = []
        for s in referred_students:
            students_list.append({
                'id': s.id,
                'first_name': s.first_name or s.username,
                'grade_tier': s.grade_tier,
                'age': s.age,
                'region': s.region or 'N/A',
                'school_name': s.school_name or 'N/A',
                'date_joined': s.date_joined
            })

        region_counts = {}
        school_counts = {}
        for s in referred_students:
            r = s.region or 'Unknown Region'
            sch = s.school_name or 'Unknown Institution'
            region_counts[r] = region_counts.get(r, 0) + 1
            school_counts[sch] = school_counts.get(sch, 0) + 1

        region_breakdown = [{'name': k, 'count': v} for k, v in region_counts.items()]
        school_breakdown = [{'name': k, 'count': v} for k, v in school_counts.items()]

        return Response({
            'referral_code': referral_code,
            'clicks': clicks,
            'total_signups': total_signups,
            'conversion_rate': conversion_rate,
            'students': students_list,
            'regions': sorted(region_breakdown, key=lambda x: x['count'], reverse=True),
            'institutions': sorted(school_breakdown, key=lambda x: x['count'], reverse=True)
        })


class ReferralClickAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        referral_code = request.data.get('referral_code', '').strip()
        if not referral_code:
            return Response({'error': 'Referral code is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # CustomUser lookup
        user = CustomUser.objects.filter(referral_code=referral_code).first()
        if user:
            user.referral_clicks = user.referral_clicks + 1
            user.save(update_fields=['referral_clicks'])
            return Response({'message': 'Click logged for partner.'}, status=status.HTTP_200_OK)

        # ReferralPartner lookup fallback
        partner = ReferralPartner.objects.filter(referral_code=referral_code).first()
        if partner:
            return Response({'message': 'Click logged for partner.'}, status=status.HTTP_200_OK)

        return Response({'error': 'Invalid referral code.'}, status=status.HTTP_404_NOT_FOUND)


class AdminDashboardAPIView(APIView):
    permission_classes = [IsAdminUserOrStaff]

    def get(self, request):
        if not request.user.is_staff and not request.user.is_superuser:
            return Response({'error': 'Admin privileges required.'}, status=403)
        try:
            return self._get_data(request)
        except Exception as exc:
            logger.error("AdminDashboardAPIView unhandled error: %s", exc, exc_info=True)
            return Response(
                {'error': 'Failed to load admin dashboard. Database may be temporarily unavailable.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def _get_data(self, request):

        total_users = CustomUser.objects.filter(is_staff=False).count()
        vip_users = CustomUser.objects.filter(is_staff=False, is_vip=True).count()
        free_users = total_users - vip_users

        # Grade distribution

        grade_tiers = [
            ('Grade 12', Q(grade_tier__icontains='Grade 12')),
            ('Freshman', Q(grade_tier__icontains='Freshman') | Q(grade_tier__icontains='University')),
            ('Prep 11', Q(grade_tier__icontains='11')),
            ('Remedial', Q(grade_tier__icontains='Remedial')),
        ]
        grade_dist = []
        for name, q_filter in grade_tiers:
            count = CustomUser.objects.filter(is_staff=False).filter(q_filter).count()
            pct = int((count / total_users) * 100) if total_users > 0 else 0
            grade_dist.append({'name': name, 'count': count, 'percentage': pct})

        all_users = CustomUser.objects.filter(is_staff=False)
        
        # Region distribution
        region_counts = all_users.exclude(region__isnull=True).exclude(region='').values('region').annotate(count=Count('id')).order_by('-count')[:10]
        region_dist = []
        for item in region_counts:
            pct = int((item['count'] / total_users) * 100) if total_users > 0 else 0
            region_dist.append({'name': item['region'], 'count': item['count'], 'percentage': pct})

        # Institution distribution
        school_counts = all_users.exclude(school_name__isnull=True).exclude(school_name='').values('school_name').annotate(count=Count('id')).order_by('-count')[:10]
        school_dist = []
        for item in school_counts:
            pct = int((item['count'] / total_users) * 100) if total_users > 0 else 0
            school_dist.append({'name': item['school_name'], 'count': item['count'], 'percentage': pct})

        # Gender distribution
        genders = ['Male', 'Female', 'Other']
        gender_dist = []
        for g in genders:
            count = all_users.filter(gender=g).count()
            pct = int((count / total_users) * 100) if total_users > 0 else 0
            gender_dist.append({'name': g, 'count': count, 'percentage': pct})

        # Age distribution
        age_counts = all_users.exclude(age__isnull=True).values('age').annotate(count=Count('age')).order_by('age')
        age_dist = [{'age': item['age'], 'count': item['count']} for item in age_counts]

        # Discovery channel distribution
        channel_counts = {}
        for u in all_users:
            channels = u.discovery_channels
            if isinstance(channels, list):
                for ch in channels:
                    channel_counts[ch] = channel_counts.get(ch, 0) + 1
            elif isinstance(channels, str):
                channel_counts[channels] = channel_counts.get(channels, 0) + 1
        discovery_dist = []
        for ch, count in channel_counts.items():
            pct = int((count / total_users) * 100) if total_users > 0 else 0
            discovery_dist.append({'name': ch, 'count': count, 'percentage': pct})
        discovery_dist = sorted(discovery_dist, key=lambda x: x['count'], reverse=True)

        # Receipts list
        receipts = TransactionReceipt.objects.all().order_by('-created_at')
        serializer = TransactionReceiptSerializer(receipts, many=True)

        # Production referral conversion data
        partners = ReferralPartner.objects.all().order_by('-created_at')
        partners_data = []
        for partner in partners:
            referred_users = CustomUser.objects.filter(referred_by_code=partner.referral_code, is_staff=False)
            signup_count = referred_users.count()
            category_counts = {}
            for name, q_filter in grade_tiers:
                category_counts[name] = referred_users.filter(q_filter).count()
            
            partners_data.append({
                'id': partner.id,
                'name': partner.name,
                'referral_code': partner.referral_code,
                'total_signups': signup_count,
                'created_at': partner.created_at,
                'categories': category_counts
            })

        student_referrals = []
        students_with_refs = CustomUser.objects.filter(is_staff=False).exclude(referral_code='')
        for s in students_with_refs:
            referred_users = CustomUser.objects.filter(referred_by_code=s.referral_code, is_staff=False)
            signup_count = referred_users.count()
            if signup_count > 0:
                student_referrals.append({
                    'username': s.username,
                    'referral_code': s.referral_code,
                    'total_signups': signup_count
                })

        return Response({
            'total_users': total_users,
            'vip_users': vip_users,
            'free_users': free_users,
            'demographics': {
                'grade_distribution': grade_dist,
                'gender_distribution': gender_dist,
                'discovery_distribution': discovery_dist,
                'age_distribution': age_dist,
                'region_distribution': region_dist,
                'institution_distribution': school_dist
            },
            'receipts': serializer.data,
            'referral_partners': partners_data,
            'student_referrals': student_referrals
        })




