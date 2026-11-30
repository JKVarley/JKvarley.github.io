let lyrics = [];

document.querySelector("#send").addEventListener("click", async () => {
  const tone = document.querySelector("#tone").value;
  const lyric = document.querySelector("#lyric").value.trim();
  const output = document.querySelector("#output");

  if (!lyric) {
    output.textContent = "Write a lyric line first.";
    return;
  }

  lyrics.push("You: " + lyric);

  const prompt = `
  You are helping write an original song one line at a time.
  The tone or genre is:
  ${tone}
  Here are the lyrics so far:
  ${lyrics.join("\n")}
  Write exactly one new lyric line that follows the last line.
  Do not repeat a line or add a label or explanation.
  `;

  output.textContent = "Thinking...\n\n" + lyrics.join("\n\n");
  try {
    let nextLine = await chat(prompt);
    lyrics.push("Model: " + nextLine.trim());
    output.textContent = lyrics.join("\n\n");
    document.querySelector("#lyric").value = "";
  } catch (error) {
    lyrics.pop();
    output.textContent = lyrics.join("\n\n");
    output.textContent += (output.textContent ? "\n\n" : "") +
      "Could not get a reply: " + error.message;
    console.error(error);
  }
});
