from django import forms
from django.contrib.auth.forms import UserCreationForm
from .models import CustomUser

class StudentCreationForm(UserCreationForm):
    email = forms.EmailField(required=True, help_text="A valid email address is required.")
    age = forms.IntegerField(required=True, min_value=1, help_text="Please enter your age.")
    school_name = forms.CharField(required=True, max_length=255, help_text="Enter the name of your school or institution.")

    class Meta(UserCreationForm.Meta):
        model = CustomUser
        fields = UserCreationForm.Meta.fields + ('email', 'age', 'school_name')
