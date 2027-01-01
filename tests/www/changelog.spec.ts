import { expect } from "chai";
import { createChangelogLoader } from "../../src/www/core/changelog";

describe("Changelog loader", function () {
  it("shares pending and cached downloads separately for each service", async function () {
    const urls: string[] = [];
    const load = createChangelogLoader(async (url) => {
      urls.push(String(url));
      return new Response(String(url).split("/").pop());
    });

    const results = await Promise.all([
      load("game"),
      load("website"),
      load("game")
    ]);
    expect(results).to.deep.equal([
      "GAME_CHANGELOG.md",
      "WEBSITE_CHANGELOG.md",
      "GAME_CHANGELOG.md"
    ]);
    expect(await load("website")).to.equal("WEBSITE_CHANGELOG.md");
    expect(urls).to.have.length(2);
  });

  it("keeps good text across HTTP and network failures, then retries", async function () {
    let time = 0;
    let calls = 0;
    const load = createChangelogLoader(
      async () => {
        calls++;
        if (calls === 2) return new Response("", { status: 429 });
        if (calls === 3) throw new Error("unavailable");
        return new Response(`revision ${calls}`);
      },
      () => time
    );

    expect(await load("game")).to.equal("revision 1");
    time += 60 * 60 * 1000;
    expect(await load("game")).to.equal("revision 1");
    expect(await load("game")).to.equal("revision 1");
    expect(calls).to.equal(2);
    time += 30000;
    expect(await load("game")).to.equal("revision 1");
    time += 30000;
    expect(await load("game")).to.equal("revision 4");
  });

  it("recovers when a startup download fails", async function () {
    let time = 0;
    const load = createChangelogLoader(
      async () =>
        time === 0 ? new Response("", { status: 503 }) : new Response("ready"),
      () => time
    );

    expect(await load("website")).to.equal("Failed to load website changelog!");
    time = 30000;
    expect(await load("website")).to.equal("ready");
  });
});
