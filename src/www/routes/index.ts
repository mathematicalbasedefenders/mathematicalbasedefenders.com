import express from "express";
const router = express.Router();

router.get("/", async (request, response) => {
  response.render("pages/index");
});

export { router };
