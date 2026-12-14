// The friends' feed (update 19): "From your friends" on the Home page.
// Post one of your drawings (a small picture of it) and your friends see
// it for 30 days. Tap one to see it big, give it a heart and comment.
// You can take your own post down, and delete any comment on it.
// Only you and your friends see a post (not if either of you blocked the
// other). Up to 5 posts a day. On the server: feed_posts, feed_likes,
// feed_comments and friend_feed().
// Remix: draw on your own copy of a friend's post. Its name says whose
// it was ("Remix of Alex's Cat"), so that goes with it everywhere.

let feedPosts = []; // [{ id, author, title, picture, created_at, likes, liked, comments }]
let feedOpen = null; // the post that's open (its window)

// Load it again (the Home page shows it)
async function refreshFeed() {
  const section = document.getElementById("feedSection");
  if (!currentUser || !Server.friendFeed) return;
  try {
    feedPosts = await Server.friendFeed();
  } catch (problem) {
    section.hidden = true; // (no update 19 on the server yet)
    return;
  }
  feedPosts = feedPosts.filter((p) => safePicture(p.picture));
  await learnPeople(feedPosts.map((p) => p.author));
  section.hidden = false;
  showFeed();
}

// "just now", "5 min ago", "3 h ago", "2 days ago"
function agoWords(when) {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(when)) / 60000));
  if (minutes < 2) return "just now";
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + " h ago";
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : days + " days ago";
}
function feedAuthorName(id) {
  return id === currentUser.id ? "You" : nameOf(id);
}

// The row of posts
function showFeed() {
  const list = document.getElementById("feedList");
  list.textContent = "";
  for (const post of feedPosts) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "feedCard";
    card.title = (post.title || "A drawing") + ", by " + feedAuthorName(post.author);
    const picture = document.createElement("img");
    picture.src = post.picture;
    picture.alt = post.title || "A drawing";
    picture.loading = "lazy";
    const who = document.createElement("span");
    who.className = "feedCardWho";
    const name = document.createElement("b");
    name.textContent = feedAuthorName(post.author);
    styleName(name, post.author); // (their name colour: looks.js)
    who.append(avatarElement(post.author, 26), name);
    if (post.close_only) {
      const close = iconElement("star");
      close.classList.add("feedCloseTag");
      close.setAttribute("aria-label", "Close friends only");
      who.appendChild(close);
      card.title += " (close friends only)";
    }
    const counts = document.createElement("span");
    counts.className = "feedCardCounts";
    const hearts = document.createElement("span");
    hearts.className = post.liked ? "liked" : "";
    hearts.append(iconElement("heart"), document.createTextNode(String(post.likes || 0)));
    const talk = document.createElement("span");
    talk.append(iconElement("message-circle"), document.createTextNode(String(post.comments || 0)));
    counts.append(hearts, talk);
    card.append(picture, who, counts);
    card.addEventListener("click", () => openPost(post.id));
    list.appendChild(card);
  }
  if (!feedPosts.length) {
    const none = document.createElement("p");
    none.className = "feedNone";
    none.textContent = "Nothing here yet. Post one of your drawings for your friends to see!";
    list.appendChild(none);
  }
}

// ----- One post, big: hearts and comments -----
async function openPost(id) {
  const post = feedPosts.find((p) => p.id === id);
  if (!post) return;
  feedOpen = post;
  document.getElementById("feedPostMessage").textContent = "";
  document.getElementById("feedCommentInput").value = "";
  showPost();
  showPostComments([]);
  const dialog = document.getElementById("feedPostDialog");
  if (!dialog.open) dialog.showModal();
  await loadPostComments();
}
function showPost() {
  const post = feedOpen;
  if (!post) return;
  const mine = post.author === currentUser.id;
  const picture = document.getElementById("feedPostPicture");
  picture.src = post.picture;
  picture.alt = post.title || "A drawing";
  const face = document.getElementById("feedPostFace");
  face.textContent = "";
  face.appendChild(profileLink(avatarElement(post.author, 44), post.author)); // (profile.js)
  document.getElementById("feedPostTitle").textContent = post.title || "Untitled";
  document.getElementById("feedPostBy").textContent = "By " + feedAuthorName(post.author) + " · " + agoWords(post.created_at);
  const like = document.getElementById("feedPostLike");
  const n = Number(post.likes) || 0;
  setIconLabel(like, "heart", String(n));
  like.classList.toggle("on", Boolean(post.liked));
  like.setAttribute("aria-pressed", post.liked ? "true" : "false");
  like.setAttribute("aria-label", (post.liked ? "Take your heart back" : "Give it a heart") + " (" + n + (n === 1 ? " heart)" : " hearts)"));
  like.title = post.liked ? "Take your heart back" : "Give it a heart";
  document.getElementById("feedPostRemove").hidden = !mine;
  document.getElementById("feedPostRemix").hidden = mine;
  document.getElementById("feedPostReport").hidden = mine;
}
async function loadPostComments() {
  const post = feedOpen;
  let comments;
  try {
    comments = await Server.postComments(post.id);
  } catch (problem) {
    document.getElementById("feedPostMessage").textContent = friendlyError(problem);
    return;
  }
  if (feedOpen !== post) return;
  await learnPeople(comments.map((c) => c.author));
  post.comments = comments.length;
  showPostComments(comments);
  showFeed();
}
function showPostComments(comments) {
  const box = document.getElementById("feedComments");
  box.textContent = "";
  const post = feedOpen;
  for (const c of comments) {
    const row = document.createElement("div");
    row.className = "feedComment";
    const words = document.createElement("div");
    words.className = "feedCommentWords";
    const name = document.createElement("b");
    name.textContent = feedAuthorName(c.author);
    const when = document.createElement("small");
    when.textContent = agoWords(c.created_at);
    const body = document.createElement("p");
    body.textContent = c.body;
    words.append(name, when, body);
    row.append(avatarElement(c.author, 32), words);
    // Your own comment, or any comment on your post: ✕
    if (c.author === currentUser.id || post.author === currentUser.id) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "roundButton feedCommentRemove";
      remove.title = "Delete this comment";
      remove.setAttribute("aria-label", "Delete this comment");
      remove.appendChild(iconElement("x"));
      remove.addEventListener("click", () => removeComment(c.id));
      row.appendChild(remove);
    }
    box.appendChild(row);
  }
  if (!comments.length) {
    const none = document.createElement("p");
    none.className = "feedNone";
    none.textContent = "No comments yet.";
    box.appendChild(none);
  }
}
async function togglePostLike() {
  const post = feedOpen;
  if (!post) return;
  const want = !post.liked;
  const before = { liked: post.liked, likes: post.likes };
  post.liked = want; // (straight away; the server's number comes after)
  post.likes = Math.max(0, (Number(post.likes) || 0) + (want ? 1 : -1));
  showPost();
  showFeed();
  try {
    post.likes = await Server.likePost(post.id, want);
  } catch (problem) {
    Object.assign(post, before);
    document.getElementById("feedPostMessage").textContent = friendlyError(problem);
  }
  showPost();
  showFeed();
}
async function sendComment(event) {
  event.preventDefault();
  const post = feedOpen;
  const box = document.getElementById("feedCommentInput");
  const words = box.value.trim().slice(0, 200);
  if (!post || !words) return;
  const send = document.getElementById("feedCommentSend");
  send.disabled = true;
  try {
    await Server.addPostComment(post.id, words);
    box.value = "";
    document.getElementById("feedPostMessage").textContent = "";
  } catch (problem) {
    document.getElementById("feedPostMessage").textContent = /row-level security/.test(String(problem && problem.message))
      ? "You can't comment right now (you've sent lots of comments, or several people reported you)."
      : friendlyError(problem);
  }
  send.disabled = false;
  await loadPostComments();
}
async function removeComment(id) {
  try {
    await Server.deletePostComment(id);
  } catch (problem) {
    document.getElementById("feedPostMessage").textContent = friendlyError(problem);
    return;
  }
  await loadPostComments();
}
async function removePost() {
  const post = feedOpen;
  if (!post) return;
  const sure = await askYesNo("Take this post down?", {
    words: "Your friends won't see it any more. (Your drawing stays in My drawings.)",
    yes: "Take it down",
    no: "Keep it",
    danger: true,
  });
  if (!sure) return;
  try {
    await Server.deletePost(post.id);
  } catch (problem) {
    document.getElementById("feedPostMessage").textContent = friendlyError(problem);
    return;
  }
  document.getElementById("feedPostDialog").close();
  await refreshFeed();
}
// ----- Remix: a new drawing of yours, with their picture on it -----
function remixTitle(post) {
  const theirs = nameOf(post.author) + "'s " + (post.title || "drawing");
  return ("Remix of " + theirs).slice(0, 60);
}
async function remixPost() {
  const post = feedOpen;
  if (!post || !safePicture(post.picture)) return;
  const picture = new Image();
  try {
    picture.src = post.picture;
    await picture.decode();
  } catch (problem) {
    document.getElementById("feedPostMessage").textContent = "Sunrise couldn't open that picture.";
    return;
  }
  document.getElementById("feedPostDialog").close();
  await startFromTemplate({ title: remixTitle(post), picture, parts: [] }); // (templates.js)
}
document.getElementById("feedPostRemix").addEventListener("click", remixPost);
document.getElementById("feedPostLike").addEventListener("click", togglePostLike);
document.getElementById("feedCommentForm").addEventListener("submit", sendComment);
document.getElementById("feedPostRemove").addEventListener("click", removePost);
document.getElementById("feedPostReport").addEventListener("click", function () {
  if (feedOpen) openReport(feedOpen.author, null); // (report.js)
});
document.getElementById("feedPostClose").addEventListener("click", () => document.getElementById("feedPostDialog").close());
document.getElementById("feedPostDialog").addEventListener("close", function () {
  if (this.open) return;
  feedOpen = null;
});

// ----- Post a drawing: pick one of yours -----
function openFeedPicker() {
  const list = document.getElementById("feedPickList");
  list.textContent = "";
  document.getElementById("feedPickMessage").textContent = "";
  const mine = allDrawings.filter((d) => d.owner === currentUser.id && d.picture);
  for (const d of mine) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "profileArtChoice";
    const picture = document.createElement("img");
    picture.src = d.picture;
    picture.alt = "";
    const name = document.createElement("span");
    name.textContent = d.title || "Untitled";
    choice.append(picture, name);
    choice.addEventListener("click", () => postDrawing(d));
    list.appendChild(choice);
  }
  if (!mine.length) {
    const none = document.createElement("p");
    none.className = "profileNone";
    none.textContent = "No drawings of your own yet. Draw something, then come back!";
    list.appendChild(none);
  }
  const dialog = document.getElementById("feedPickDialog");
  if (!dialog.open) dialog.showModal();
}
// From a drawing's card (Post): ask first
async function postDrawingAsk(drawing) {
  const sure = await askYesNo("Post “" + drawing.title + "”?", {
    words: "Your friends see it on their Home page for 30 days, and can give it a heart and comment.",
    yes: "Post it",
  });
  if (sure) postDrawing(drawing);
}
// Post it (a small copy of its picture: profileArtPicture, profile.js)
async function postDrawing(drawing) {
  // (from the picker: its message line; from a card: the Home page's)
  const message = document.getElementById(document.getElementById("feedPickDialog").open ? "feedPickMessage" : "homeMessage");
  const choices = document.querySelectorAll("#feedPickList button");
  for (const b of choices) b.disabled = true;
  message.textContent = "Posting…";
  try {
    const small = await profileArtPicture(drawing.picture);
    // (from the picker: maybe only for your close friends, profilemore.js)
    const closeOnly = document.getElementById("feedPickDialog").open && document.getElementById("feedCloseOnly").checked;
    await Server.postToFeed(String(drawing.title || "").slice(0, 60), small, closeOnly);
  } catch (problem) {
    message.textContent = /row-level security/.test(String(problem && problem.message))
      ? "You can post up to 5 drawings a day. Try again tomorrow."
      : /feed_posts/.test(String(problem && problem.message))
        ? "The feed needs the server's update 19 first (supabase/updates/update-19-bin-feed-friends.sql)."
        : friendlyError(problem);
    for (const b of choices) b.disabled = false;
    return;
  }
  const dialog = document.getElementById("feedPickDialog");
  if (dialog.open) dialog.close();
  document.getElementById("homeMessage").textContent = "Posted! Your friends can see “" + drawing.title + "” on their Home page.";
  await refreshFeed();
}
