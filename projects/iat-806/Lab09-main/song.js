let lyrics = [];

document.querySelector("#send").addEventListener("click", async () => {
  const tone = document.querySelector("#tone").value;
  const style = document.querySelector("#style").value;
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
  The artist or band reference is:
  ${style}
  Use the artist or band only as musical inspiration. imitate their
  distinctive style but Keep the song original.
  Here are the lyrics so far:
  ${lyrics.join("\n")}
  Write exactly one new lyric line that follows the last line.
  Do not repeat a line or add any labels, comments, or explanations. Just write the lyric based on the previous lyrics. Try to make the rhythm and rhyhme scheme genre-appropriate.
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
