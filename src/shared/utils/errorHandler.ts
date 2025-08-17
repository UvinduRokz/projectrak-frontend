import { AxiosError } from "axios";
import { ApiError } from "../types/dto";

export const handleApiError = (error: AxiosError<ApiError>): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.response?.data?.errors && error.response.data.errors.length > 0) {
    return error.response.data.errors.join(", ");
  }

  switch (error.response?.status) {
    case 400:
      return "Invalid request. Please check your input.";
    case 401:
      return "Unauthorized. Please sign in again.";
    case 403:
      return "Access denied. You do not have permission for this action.";
    case 404:
      return "Resource not found.";
    case 500:
      return "Internal server error. Please try again later.";
    default:
      return error.message || "An unexpected error occurred.";
  }
};

export const isNetworkError = (error: AxiosError): boolean => {
  return !error.response && error.code !== "ECONNABORTED";
};
