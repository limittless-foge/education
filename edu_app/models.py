from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

class CustomUser(AbstractUser):
    age = models.IntegerField(null=True, blank=True)
    school_name = models.CharField(max_length=255, null=True, blank=True)
    region = models.CharField(max_length=100, null=True, blank=True)
    is_vip = models.BooleanField(default=False)
    grade_tier = models.CharField(max_length=50, default="Grade 12")
    discovery_channels = models.JSONField(default=list, blank=True)
    gender = models.CharField(max_length=20, default="Other")
    referral_code = models.CharField(max_length=50, blank=True, unique=True)
    referred_by_code = models.CharField(max_length=50, blank=True, null=True)
    telegram_handle = models.CharField(max_length=100, blank=True, null=True)
    role = models.CharField(max_length=50, default='student')
    referral_clicks = models.IntegerField(default=0)

    def save(self, *args, **kwargs):
        if self.is_staff and self.role != 'admin':
            self.role = 'admin'
        super().save(*args, **kwargs)

    def __str__(self):
        return self.username


class ReferralPartner(models.Model):
    name = models.CharField(max_length=150)
    referral_code = models.CharField(max_length=50, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.referral_code})"


class Subject(models.Model):
    title = models.CharField(max_length=150)
    description = models.TextField()

    def __str__(self):
        return self.title


class Chapter(models.Model):
    subject = models.ForeignKey(Subject, related_name='chapters', on_delete=models.CASCADE)
    title = models.CharField(max_length=150)
    order_number = models.IntegerField()
    content = models.TextField(blank=True, default="")
    video_url = models.URLField(blank=True, null=True)
    notes_file = models.FileField(upload_to='notes/', blank=True, null=True)

    class Meta:
        ordering = ['order_number']

    def __str__(self):
        return f"{self.subject.title} - Ch.{self.order_number}: {self.title}"


class Question(models.Model):
    CORRECT_ANSWER_CHOICES = [
        ('A', 'A'),
        ('B', 'B'),
        ('C', 'C'),
        ('D', 'D'),
    ]
    chapter = models.ForeignKey(Chapter, related_name='questions', on_delete=models.CASCADE)
    text = models.TextField()
    option_a = models.CharField(max_length=255)
    option_b = models.CharField(max_length=255)
    option_c = models.CharField(max_length=255)
    option_d = models.CharField(max_length=255)
    correct_answer = models.CharField(max_length=1, choices=CORRECT_ANSWER_CHOICES)
    explanation = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"Q{self.id}: {self.text[:50]}..."


class Badge(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    icon = models.CharField(max_length=50, default='fa-award')
    criteria_xp = models.IntegerField(default=100)

    def __str__(self):
        return f"{self.name} (XP >= {self.criteria_xp})"


class UserProgress(models.Model):
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='progress')
    xp_points = models.IntegerField(default=0)
    level = models.IntegerField(default=1)
    completed_chapters = models.ManyToManyField(Chapter, blank=True, related_name='completed_by')
    unlocked_badges = models.ManyToManyField(Badge, blank=True, related_name='unlocked_by_users')
    
    # Streak tracking fields
    streak_days = models.IntegerField(default=0)
    last_activity_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} Progress (Lvl {self.level}, {self.xp_points} XP, {self.streak_days}d Streak)"

    def add_xp(self, amount):
        """Adds XP and returns True if the user leveled up."""
        self.xp_points += amount
        new_level = (self.xp_points // 100) + 1
        if new_level > self.level:
            self.level = new_level
            self.save()
            return True
        self.save()
        return False

    def update_streak(self):
        """Evaluates daily activity streak and returns (streak_updated_bool, xp_bonus)."""
        today = timezone.localdate()
        if self.last_activity_date is None:
            self.streak_days = 1
            self.last_activity_date = today
            self.add_xp(5)
            self.save()
            return True, 5
        else:
            delta = today - self.last_activity_date
            if delta.days == 1:
                self.streak_days += 1
                self.last_activity_date = today
                self.add_xp(5)
                self.save()
                return True, 5
            elif delta.days > 1:
                self.streak_days = 1
                self.last_activity_date = today
                self.add_xp(5)
                self.save()
                return True, 5
            else:
                return False, 0


class QuizAttempt(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='quiz_attempts')
    chapter = models.ForeignKey(Chapter, on_delete=models.CASCADE)
    score = models.IntegerField()
    total_questions = models.IntegerField()
    percentage = models.IntegerField()
    completed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.chapter.title}: {self.score}/{self.total_questions} ({self.percentage}%)"


class TransactionReceipt(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='transaction_receipts')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    reference_number = models.CharField(max_length=100)
    screenshot = models.FileField(upload_to='proofs/', blank=True, null=True)
    approval_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    is_telegram = models.BooleanField(default=False)
    telegram_handle = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - Ref: {self.reference_number} ({self.approval_status})"

    def save(self, *args, **kwargs):
        if self.approval_status == 'APPROVED':
            self.user.is_vip = True
            self.user.save(update_fields=['is_vip'])
        super().save(*args, **kwargs)



# Post-save receiver to automatically create user progress profile
@receiver(post_save, sender=CustomUser)
def create_user_progress(sender, instance, **kwargs):
    UserProgress.objects.get_or_create(user=instance)


from django.db.models.signals import pre_save

@receiver(pre_save, sender=CustomUser)
def auto_generate_referral_code(sender, instance, **kwargs):
    if not instance.referral_code:
        import uuid
        import random
        base_code = f"TC-{instance.username.upper()}" if instance.username else "TC"
        base_code = "".join(c for c in base_code if c.isalnum() or c == '-')
        
        code = f"{base_code}-{random.randint(100, 999)}"
        while CustomUser.objects.filter(referral_code=code).exists() or ReferralPartner.objects.filter(referral_code=code).exists():
            code = f"{base_code}-{random.randint(1000, 9999)}"
        instance.referral_code = code

