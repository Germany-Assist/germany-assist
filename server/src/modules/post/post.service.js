import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import postRepository from "./post.repository.js";
import { uploadTimelineMedia } from "../timeline/timeline.media.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";

const normalizeBoolean = (value) => value === true || value === "true";

async function createNewPost({ body, auth, transaction, files = [] }) {
  const { description } = body;
  const timelineId = hashIdUtil.hashIdDecode(body.timelineId);
  const timeline = await postRepository.authorizePostCreation(
    timelineId,
    auth.relatedId,
  );
  const newPostData = {
    timelineId,
    description: maskContactInfo(description).text,
    isPinned: normalizeBoolean(body.isPinned),
  };
  const post = await postRepository.createNewPost(newPostData, transaction);

  await uploadTimelineMedia({
    files,
    ownerType: "post",
    ownerId: post.id,
    userId: auth.id,
    transaction,
  });

  return post;
}

async function setPostPinned(postId, serviceProviderId, isPinned) {
  const decodedId = hashIdUtil.hashIdDecode(postId);
  if (!decodedId) {
    throw new AppError(422, "invalid post id", true, "invalid post id");
  }
  const post = await postRepository.findOwnedPost(decodedId, serviceProviderId);
  if (!post) {
    throw new AppError(403, "permission denied", true, "permission denied");
  }
  post.isPinned = Boolean(isPinned);
  await post.save();
  return post;
}

const postServices = {
  createNewPost,
  setPostPinned,
};
export default postServices;
