from dotenv import load_dotenv
from langchain.agents import create_agent
from pydantic import BaseModel, Field

from tools import study_hours

load_dotenv()


class StudyPlan(BaseModel):
    topics: list[str] = Field(description="Topics in order")
    hours_per_topic: float
    total_hours: float
    tip: str = Field(description="One motivating tip")


planner = create_agent(
    model="google_genai:gemini-3.5-flash-lite",
    tools=[study_hours],
    system_prompt="You create short study plans.",
    response_format=StudyPlan,   # jawab hamesha StudyPlan object hoga
)

if __name__ == "__main__":
    r = planner.invoke({"messages": [{"role": "user",
        "content": "Plan LangChain basics, 1 hour per topic"}]})
    plan: StudyPlan = r["structured_response"]

    print("Topics:")
    for i, t in enumerate(plan.topics, 1):
        print(f"  {i}. {t}")
    print(f"Hours per topic: {plan.hours_per_topic}")
    print(f"Total hours:     {plan.total_hours}")
    print(f"Tip:             {plan.tip}")