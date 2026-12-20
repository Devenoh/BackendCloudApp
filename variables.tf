variable "aws_region" {
  description = "Primary AWS region"
  type        = string
  default     = "eu-north-1"
}

variable "instance_name" {
  description = "Value of the EC2 instance's Name tag"
  type        = string
  default     = "sandbox"
}

variable "instance_type" {
  description = "The EC2 instance's type"
  type        = string
  default     = "t3.micro"
}
