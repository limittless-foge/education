from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'age', 'school_name', 'is_vip', 'is_staff', 'grade_tier', 'discovery_channels', 'gender', 'referral_code', 'referred_by_code', 'telegram_handle', 'role']
        read_only_fields = ['id', 'is_vip', 'is_staff', 'referral_code']

class ManualRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    age = serializers.IntegerField(required=True, min_value=1)
    school_name = serializers.CharField(required=False, allow_blank=True, default='')
    first_name = serializers.CharField(required=True, max_length=150)
    grade_tier = serializers.CharField(required=False, default='Grade 12 Prep')
    discovery_channels = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    gender = serializers.CharField(required=False, default='Other')
    referred_by_code = serializers.CharField(required=False, allow_blank=True, default='')
    telegram_handle = serializers.CharField(required=False, allow_blank=True, default='')
    role = serializers.CharField(required=False, default='student')
    region = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = User
        fields = ['username', 'password', 'first_name', 'age', 'school_name', 'email', 'grade_tier', 'discovery_channels', 'gender', 'referred_by_code', 'telegram_handle', 'role', 'region']
        extra_kwargs = {
            'email': {'required': False, 'allow_blank': True}
        }

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            age=validated_data['age'],
            school_name=validated_data.get('school_name', ''),
            email=validated_data.get('email', ''),
            grade_tier=validated_data.get('grade_tier', 'Grade 12 Prep'),
            discovery_channels=validated_data.get('discovery_channels', []),
            gender=validated_data.get('gender', 'Other'),
            referred_by_code=validated_data.get('referred_by_code', ''),
            telegram_handle=validated_data.get('telegram_handle', ''),
            role=validated_data.get('role', 'student'),
            region=validated_data.get('region', '')
        )
        user.save()
        return user

class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)
