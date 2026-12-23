// The combat, dialogue and reward tests play through any new word checks.
function passWords() {
  if (!$("#testWords")) return;
  $("#testWords").click();
  const words=[...Object.keys(STORY_VOCAB), ...WORDS.map((_,k)=>k)].map(storyWord);
  for (let i=0;$("#wordForm") && i<6;i++) {
    const text=$("#wordPrompt").textContent, matches=words.filter(w=>w.en===text);
    if (matches.length!==1) throw Error("Ambiguous prompt "+text);
    $("#wordInput").value=matches[0].ro;
    $("#wordForm button").click();
  }
  if (screen===storySession) throw Error("Could not finish story words");
}
