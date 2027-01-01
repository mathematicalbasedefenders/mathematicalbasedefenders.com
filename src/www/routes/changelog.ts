import express from "express";
import MarkdownIt from "markdown-it";
import { createChangelogLoader } from "../core/changelog";

const router = express.Router();
const md = MarkdownIt();
const loadText = createChangelogLoader();

// Start both downloads when the router loads, without delaying server startup.
void loadText("game");
void loadText("website");

router.get("/changelog", (request, response) => {
  response.redirect("/changelog/game");
});

router.get("/changelog/:service", async (request, response) => {
  const service = request.params.service;
  if (service !== "game" && service !== "website") {
    response.redirect("/changelog/game");
    return;
  }

  const data = {
    text: md.render(await loadText(service)),
    part: service === "game" ? "Game" : "Website"
  };
  response.render("pages/changelog", { data });
});

export { router };
