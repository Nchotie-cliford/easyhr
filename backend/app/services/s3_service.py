import boto3
from botocore.exceptions import ClientError
from app.core.config import settings
import uuid


def get_s3_client():
    return boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION,
    )


def upload_cv(file_bytes: bytes, filename: str, candidate_id: uuid.UUID) -> str:
    """Upload CV to S3 and return the S3 key."""
    s3 = get_s3_client()
    ext = filename.rsplit(".", 1)[-1].lower()
    key = f"cvs/{candidate_id}/{uuid.uuid4()}.{ext}"
    s3.put_object(
        Bucket=settings.S3_BUCKET_NAME,
        Key=key,
        Body=file_bytes,
        ContentType=_content_type(ext),
    )
    return key


def generate_presigned_url(s3_key: str, expiry: int = 3600) -> str:
    """Generate a pre-signed URL for temporary CV access."""
    s3 = get_s3_client()
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.S3_BUCKET_NAME, "Key": s3_key},
        ExpiresIn=expiry,
    )


def delete_cv(s3_key: str) -> None:
    s3 = get_s3_client()
    try:
        s3.delete_object(Bucket=settings.S3_BUCKET_NAME, Key=s3_key)
    except ClientError:
        pass


def _content_type(ext: str) -> str:
    return {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "txt": "text/plain",
    }.get(ext, "application/octet-stream")
