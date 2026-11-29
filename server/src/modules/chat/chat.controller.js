import chatService from "./chat.services.js";

export async function list(req, res, next) {
  try {
    res.status(200).json({ data: await chatService.listConversations(req.auth.id) });
  } catch (error) {
    next(error);
  }
}

export async function get(req, res, next) {
  try {
    res
      .status(200)
      .json(await chatService.getConversation(req.params.conversationId, req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function start(req, res, next) {
  try {
    res
      .status(201)
      .json(await chatService.startConversation(req.auth.id, req.body.userId));
  } catch (error) {
    next(error);
  }
}

export async function send(req, res, next) {
  try {
    const message = await chatService.sendMessage(
      req.params.conversationId,
      req.auth.id,
      req.body.body,
    );
    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
}

export async function seen(req, res, next) {
  try {
    res
      .status(200)
      .json(await chatService.markSeen(req.params.conversationId, req.auth.id));
  } catch (error) {
    next(error);
  }
}

const chatController = { list, get, start, send, seen };
export default chatController;
