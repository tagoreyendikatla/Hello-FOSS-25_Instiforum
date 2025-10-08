import React from "react";

const Post = ({ post }) => {
  return (
    <div
      key={post.id}
      className=" mx-auto  w-2/3  my-4 p-4 border rounded-lg flex flex-col gap-3  shadow-sm bg-white"
    >
      <div className="flex items-center gap-4">
        <h2 className="text-2xl font-bold ">{post.title}</h2>
        <div className="text-m rounded-full flex justify-center items-center bg-blue-400 p-1 w-20 text-center text-white">
          {" "}
          {post.flair}
        </div>
      </div>

      <p className="text-gray-700 mb-4">{post.content}</p>
      {post.image_url && (
        <img src={post.image_url} className="justify-center" alt="" />
      )}
      <div className="flex gap-3 items-center">
        <img
          src="upvote.svg"
          onClick={() => {
            handleUpvote(post);
          }}
          className={`rounded-full h-5 w-5 ${
            getVote(post.id) === "up" ? "ring-2 ring-orange-500" : ""
          }`}
        ></img>
        {post.upvotes - post.downvotes}
        <img
          src="downvote.svg"
          onClick={() => {
            handleDownvote(post);
          }}
          className={`rounded-full h-5 w-5 ${
            getVote(post.id) === "down" ? "ring-2 ring-blue-500" : ""
          }`}
        ></img>
      </div>
      <Comments postId={post.id} />
      <div className="text-sm text-gray-500">
        Posted on: {new Date(post.created_at).toLocaleDateString()}
      </div>
    </div>
  );
};

export default Post;
