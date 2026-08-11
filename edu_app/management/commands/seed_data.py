from django.core.management.base import BaseCommand
from edu_app.models import Subject, Chapter, Question, Badge

class Command(BaseCommand):
    help = 'Seeds the database with TutorCross EdTech mock subjects, chapters, quiz questions, default badges, and lesson content.'

    def handle(self, *args, **options):
        self.stdout.write('Clearing existing subjects, chapters, questions, and badges...')
        Question.objects.all().delete()
        Chapter.objects.all().delete()
        Subject.objects.all().delete()
        Badge.objects.all().delete()

        # Seed default badges
        self.stdout.write('Seeding default badges...')
        badges_data = [
            {
                'name': 'First Steps',
                'description': 'Answered your first quiz question correctly and earned XP!',
                'icon': 'fa-shoe-prints',
                'criteria_xp': 10
            },
            {
                'name': 'Rising Star',
                'description': 'Earned a total of 100 XP points by completing chapter units.',
                'icon': 'fa-star',
                'criteria_xp': 100
            },
            {
                'name': 'Super Scholar',
                'description': 'Reached 300 XP points! You are demonstrating excellent study habits.',
                'icon': 'fa-book-open-reader',
                'criteria_xp': 300
            },
            {
                'name': 'TutorCross Master',
                'description': 'Reached 500 XP points! You have mastered a significant portion of the syllabus.',
                'icon': 'fa-graduation-cap',
                'criteria_xp': 500
            },
            {
                'name': 'VIP Legend',
                'description': 'Unlocked 1000 XP points! You are an inspiration to other learners.',
                'icon': 'fa-crown',
                'criteria_xp': 1000
            }
        ]
        for b_data in badges_data:
            Badge.objects.create(**b_data)
        self.stdout.write(f"  - Created {len(badges_data)} default badges")

        # Define 3 sample subjects
        subjects_data = [
            {
                'title': 'Introduction to Python',
                'description': 'Learn core programming constructs, control flow, functions, object-oriented programming (OOP), and data structures in Python.'
            },
            {
                'title': 'Web Development with Django',
                'description': 'Master database models, REST APIs, templates, middleware, and request/response lifecycles in Django.'
            },
            {
                'title': 'Database Systems & SQL',
                'description': 'Understand relational databases, normalization, query optimizations, indexing, and SQL syntax.'
            }
        ]

        for s_idx, s_data in enumerate(subjects_data, 1):
            subject = Subject.objects.create(**s_data)
            self.stdout.write(f"Created Subject: {subject.title}")

            # Create 5 chapters per subject
            for c_idx in range(1, 6):
                lesson_content = f"""
                <p>Welcome to this unit of study on <strong>{subject.title}</strong>! In this lesson, we will explore the core pillars and architectural patterns defining this unit.</p>
                
                <h2>1. Theoretical Foundations</h2>
                <p>To understand the application of this concept, we must review the base parameters. Consider the following architectural rule:</p>
                <blockquote>"Simplifying abstractions leads to highly testable, scalable, and modular software designs."</blockquote>
                
                <h2>2. Implementation Blueprint</h2>
                <p>Below is a typical code illustration showing how this pattern is implemented in production systems:</p>
                <pre><code>def initialize_module(config):
    # Establish connection params
    print("Module initialized successfully under chapter '{c_idx}' constraints!")
    return True</code></pre>
                
                <h2>3. Key Takeaways & Best Practices</h2>
                <ul>
                    <li>Always validate inputs before state mutations.</li>
                    <li>Structure database queries to leverage indexing options.</li>
                    <li>Avoid hardcoded secrets in version control assets.</li>
                </ul>
                """
                
                chapter = Chapter.objects.create(
                    subject=subject,
                    title=f"Syllabus Unit {c_idx}: Core Concepts",
                    order_number=c_idx,
                    content=lesson_content.strip(),
                    video_url=f"https://www.youtube.com/watch?v=sample-video-{s_idx}-{c_idx}"
                )

                # Create 10 sample questions per chapter
                for q_idx in range(1, 11):
                    correct_opts = ['A', 'B', 'C', 'D']
                    correct_ans = correct_opts[(q_idx + c_idx) % 4]
                    
                    option_a = f"Option A for question {q_idx} (Incorrect)"
                    option_b = f"Option B for question {q_idx} (Incorrect)"
                    option_c = f"Option C for question {q_idx} (Incorrect)"
                    option_d = f"Option D for question {q_idx} (Incorrect)"
                    
                    if correct_ans == 'A':
                        option_a = f"Option A for question {q_idx} (Correct Answer)"
                    elif correct_ans == 'B':
                        option_b = f"Option B for question {q_idx} (Correct Answer)"
                    elif correct_ans == 'C':
                        option_c = f"Option C for question {q_idx} (Correct Answer)"
                    elif correct_ans == 'D':
                        option_d = f"Option D for question {q_idx} (Correct Answer)"
                    
                    Question.objects.create(
                        chapter=chapter,
                        text=f"Question {q_idx} on Subject '{subject.title}' - Chapter '{chapter.order_number}': Which of the following is the true condition for this topic?",
                        option_a=option_a,
                        option_b=option_b,
                        option_c=option_c,
                        option_d=option_d,
                        correct_answer=correct_ans,
                        explanation=f"Option {correct_ans} is the correct answer because it aligns with the core requirements outlined in Syllabus Unit {c_idx} of '{subject.title}'."
                    )
                self.stdout.write(f"  - Created Chapter {c_idx} with 10 questions and study content")

        self.stdout.write(self.style.SUCCESS('Successfully seeded TutorCross database!'))
