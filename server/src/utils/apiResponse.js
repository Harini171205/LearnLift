export const successResponse = ({ message = "Success", data = null, meta = null } = {}) => ({
  success: true,
  message,
  data,
  meta
});

export const errorResponse = ({
  message = "Something went wrong",
  code = "INTERNAL_ERROR",
  errors = null
} = {}) => ({
  success: false,
  message,
  code,
  errors
});
