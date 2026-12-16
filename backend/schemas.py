from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    thread_id: str = Field(..., min_length=1, max_length=128)

    @field_validator("message", "thread_id")
    @classmethod
    def must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Field must not be blank")
        return value


class PlanRequest(BaseModel):
    request: str = Field(..., min_length=1, max_length=2000)

    @field_validator("request")
    @classmethod
    def must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Request must not be blank")
        return value


class StudyPlanResponse(BaseModel):
    topics: list[str]
    hours_per_topic: float
    total_hours: float
    tip: str


class HealthResponse(BaseModel):
    status: str


class DeleteThreadResponse(BaseModel):
    ok: bool
