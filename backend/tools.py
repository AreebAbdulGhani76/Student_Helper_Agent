from langchain.tools import tool

# Sample data: apni asli class timings yahan daal dein
SCHEDULE = {
    "python": "Mon & Wed, 7-9 PM",
    "langchain": "Sat, 3-6 PM",
}

GLOSSARY = {
    "agent": "An LLM that uses tools in a loop",
    "tool": "A function the model can call",
}

@tool
def course_schedule(course: str) -> str:
    """Get the class timing for a course, e.g. 'python'."""
    return SCHEDULE.get(course.lower(), "Course not found")


@tool
def define_term(term: str) -> str:
    """Explain an AI term in one simple line."""
    return GLOSSARY.get(term.lower(), "Not in glossary")


@tool
def study_hours(topics: int, hours_per_topic: float) -> str:
    """Estimate total study hours for a plan."""
    return f"{topics * hours_per_topic} hours in total"