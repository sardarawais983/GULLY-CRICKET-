import { ExtraType } from '../types';

const URDU_ENG_COMMENTARY = {
  six: [
    "Dhamakedar shot! Ball boundary line ke paar, asmaan ko chooti hui! 6 Runs!",
    "Kamaal ka hit! Gully cricket ka sab se lamba chakka! Gulli danda style six!",
    "Utha ke khela hai aur ball seedha chatt par! Ghaib! 6 runs!",
    "Brilliant connection! What a magnificent shot, launched into orbit for six!",
    "Waah! Bat ka behtareen milaap aur ball gumshuda boundary ke paar!"
  ],
  four: [
    "Khubsoorat shot! Gaps me khela aur ball chaar runs ke liye boundary se bahar!",
    "Classic roll-the-wrist shot! Boundary ke bahar chaar runs!",
    "Tez taraar shot, fielders dore par rok na sake! Char runs!",
    "Exquisite timing! Played into the gap and races away for four!",
    "Behtareen koshish aur behtareen nateja! Chaar runs batsman ke khate me!"
  ],
  wicket: [
    "Gya! Behtareen delivery aur batsman clean bowled! Stump hawa me ud gya!",
    "Bada jhatka! Caught out! Fielder ne behtareen catch pakda!",
    "Wicket! Khubsoorat catch aur batsman ko wapis jana padega!",
    "Out! Run-out ka behtareen moka aur direct hit ne kaam tamam kr diya!",
    "Gone! Bowler ne jaal bichaya aur batsman seedha catch de baithe!"
  ],
  dot: [
    "Bowler ne khubsoorat beatein karayi, koi run nahi!",
    "Good length ball, batsman ne defender kiya, dot ball!",
    "Tez ball, batsman bilkul samajh na sake! Dot ball!",
    "Excellent line and length, batsman completely beaten!",
    "Ek aur bariya delivery! Koi run nahi mila is ball pr."
  ],
  singles: [
    "Single churaya dono batsman ne, halki si push aur tez running!",
    "Ek run safely mukammal kiya, strike rotate hui!",
    "Batsman ne ball ko dhakela aur tezi se ek run poora kar liya.",
    "Driven down to long-on for a quick single. Good rotation!",
    "Halke hatho se khela, ek run aasani se banaya!"
  ],
  twosThrees: [
    "Tez daur! Dono batsman ne do runs mukammal kar liye, behtareen running!",
    "Double lia tezi se! Fielders ka behtareen throw par badlaav nahi!",
    "Gap me ball ko dhakala aur douda-douda kr do runs bana liye!",
    "Excellent running between the wickets, pushed for two runs!"
  ],
  wide: [
    "Wider ball! Umpire ke hath khule, wide ball ka ishara aur ek extra run!",
    "Bahut bahr ki janib ball, umpire ne to wide ka faysla de dia!",
    "Wide delivery! Bowler control khote hue, wicketkeeper ne sambhala."
  ],
  noBall: [
    "No ball! Crease se aage paunv nikal gya! Ab batsman ko Free Hit milega!",
    "No ball aur agla ball free hit! Bowler mushkil me!"
  ],
  byeLegBye: [
    "Extra run! Batsman bypass kr gya aur ball ne touch lia, extra run!",
    "Leg-bye mila tezi se ek run ke sath!"
  ]
};

export function generateCommentary(
  batter: string,
  bowler: string,
  runs: number,
  extraType: ExtraType,
  isWicket: boolean,
  wicketType?: string
): string {
  let selectList: string[] = [];

  if (isWicket) {
    selectList = URDU_ENG_COMMENTARY.wicket;
  } else if (extraType === 'wd') {
    selectList = URDU_ENG_COMMENTARY.wide;
  } else if (extraType === 'nb') {
    selectList = URDU_ENG_COMMENTARY.noBall;
  } else if (extraType === 'lb' || extraType === 'b') {
    selectList = URDU_ENG_COMMENTARY.byeLegBye;
  } else if (runs === 6) {
    selectList = URDU_ENG_COMMENTARY.six;
  } else if (runs === 4) {
    selectList = URDU_ENG_COMMENTARY.four;
  } else if (runs === 0) {
    selectList = URDU_ENG_COMMENTARY.dot;
  } else if (runs === 1) {
    selectList = URDU_ENG_COMMENTARY.singles;
  } else {
    selectList = URDU_ENG_COMMENTARY.twosThrees;
  }

  const randomIndex = Math.floor(Math.random() * selectList.length);
  const baseCommentary = selectList[randomIndex];

  // Inject batsman & bowler names nicely
  return `[${bowler} to ${batter}]: ${baseCommentary}`;
}

// Offline Text-to-Speech Commentary reader
export function speakCommentary(text: string, languageCode: string = 'en-IN') {
  if ('speechSynthesis' in window) {
    // Remove metadata like [Bowler to Batsman]: for cleaner audio
    const speechText = text.replace(/^\[.*?\]:\s*/, '');
    
    // Cancel any ongoing speeches
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(speechText);
    
    // Find a nice Hindi/Urdu/English voice if available
    const voices = window.speechSynthesis.getVoices();
    const targetVoice = voices.find(
      v => v.lang.startsWith('hi') || v.lang.startsWith('ur') || v.lang.startsWith('en')
    );
    if (targetVoice) {
      utterance.voice = targetVoice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
}
