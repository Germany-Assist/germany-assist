import { errorLogger } from "../../utils/loggers.js";
import emailService from "../../services/email/email.service.js";

async function emailProcessor(job) {
  const { data, name, id } = job;
  try {
    const result = await emailService.sendEmail(data);
    if (result?.sent === false && !result.skipped) {
      throw new Error(result.error?.message || "Email delivery failed");
    }
  } catch (error) {
    errorLogger(error, {
      jobId: id,
      eventName: name,
      userId: data?.userId,
    });
    throw error;
  }
}

export default emailProcessor;
