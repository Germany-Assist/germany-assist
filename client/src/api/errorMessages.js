export const getErrorMessage = (error, fallback = "Operation Failed") => {
  const data = error.response?.data;
  if (!data) return fallback;
  const backendMessage = data?.message;
  if (!backendMessage) return error.response?.data || fallback;

  let arrayOfMessages;
  if (Array.isArray(backendMessage.errors)) {
    arrayOfMessages = backendMessage.errors.map((err) => err.msg).join("\n");
  }
  if (arrayOfMessages) {
    return arrayOfMessages;
  } else {
    return error.response?.data?.message || fallback;
  }
};
