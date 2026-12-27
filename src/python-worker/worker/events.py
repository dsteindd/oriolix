"""The events exchanged with the web application. The class name is the routing key."""
import json
from dataclasses import asdict, dataclass, fields
from typing import Self


@dataclass(frozen=True)
class IntegrationEvent:
    @classmethod
    def from_json(cls, body: bytes) -> Self:
        """Reads the PascalCase names of the web application and ignores properties unknown here."""
        payload = {_normalize(key): value for key, value in json.loads(body).items()}
        return cls(**{f.name: payload[_normalize(f.name)] for f in fields(cls)})

    def to_json(self) -> bytes:
        return json.dumps(_camel_case(asdict(self))).encode()


def _normalize(name: str) -> str:
    return name.replace("_", "").lower()


def _camel_case(value):
    if isinstance(value, dict):
        return {_camel_case_name(key): _camel_case(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [_camel_case(item) for item in value]
    return value


def _camel_case_name(name: str) -> str:
    first, *rest = name.split("_")
    return first + "".join(part.capitalize() for part in rest)


@dataclass(frozen=True)
class FileUploadedIntegrationEvent(IntegrationEvent):
    file_id: str
    file_name: str
    spec_file_name: str
    denoise_file_name: str
    spec_denoise_file_name: str


@dataclass(frozen=True)
class FilePreprocessedIntegrationEvent(IntegrationEvent):
    file_id: str
    duration_seconds: float
    sample_rate: int


@dataclass(frozen=True)
class FilePreprocessingFailedIntegrationEvent(IntegrationEvent):
    file_id: str


@dataclass(frozen=True)
class ClassificationRequestedIntegrationEvent(IntegrationEvent):
    network_id: str
    network_file_name: str
    labels: list[str]
    audio_file_id: str
    audio_file_name: str
    frame_duration: int
    frame_overlap: int


@dataclass(frozen=True)
class ClassifiedFrame:
    label: str
    confidence: float
    from_time: float
    to_time: float


@dataclass(frozen=True)
class ClassificationDoneIntegrationEvent(IntegrationEvent):
    network_id: str
    file_id: str
    report: list[ClassifiedFrame]


@dataclass(frozen=True)
class ClassificationFailedIntegrationEvent(IntegrationEvent):
    network_id: str
    file_id: str
    error: str
