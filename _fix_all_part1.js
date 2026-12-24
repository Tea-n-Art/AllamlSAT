// _fix_all_part1.js — fix bbpt1-bbpt4 passage OCR issues
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

function fix(id, field, from, to) {
  const q = findQ(id);
  if (!q) { console.log('NOT FOUND: ' + id); return; }
  if (!q[field].includes(from)) { console.log('NO MATCH ' + id + ' [' + field + ']: ' + JSON.stringify(from.slice(0,40))); return; }
  q[field] = q[field].replace(from, to);
  console.log('FIXED ' + id + ' [' + field + ']');
  fixed++;
}

// bbpt1_RW_1: "mutually , beneficial" -> "mutually beneficial"; "fungus__" -> "fungus ____"
fix('bbpt1_RW_1', 'passage', 'mutually , beneficial', 'mutually beneficial');
fix('bbpt1_RW_1', 'passage', 'the fungus__', 'the fungus ____');

// bbpt1_RW_3: "portrays his__" -> "portrays his ____"; "honoring the , centrality" -> "honoring the centrality"
fix('bbpt1_RW_3', 'passage', 'portrays his__', 'portrays his ____');
fix('bbpt1_RW_3', 'passage', 'honoring the , centrality', 'honoring the centrality');

// bbpt1_RW_4: "not avery ____ group" -> "not a very ____ group"; "paleontologist , Zhe-Xi" -> "paleontologist Zhe-Xi"
fix('bbpt1_RW_4', 'passage', 'not avery ____', 'not a very ____');
fix('bbpt1_RW_4', 'passage', 'paleontologist , Zhe-Xi', 'paleontologist Zhe-Xi');

// bbpt1_RW_5: "rarely___" -> "rarely ____"; "exhibition and designers" -> "exhibition, and designers"
fix('bbpt1_RW_5', 'passage', 'rarely___', 'rarely ____');

// bbpt1_RW_15: heavy OCR damage - reconstruct
const q15 = findQ('bbpt1_RW_15');
if (q15) {
  q15.passage = `Birds of many species ingest foods containing carotenoids, pigmented molecules that are converted into feather coloration. Coloration tends to be especially saturated in male birds, and because carotenoids also confer health benefits, these saturated colors generally serve to communicate an honest signal of a bird's overall fitness to potential mates. However, ornithologist Allison J. Shultz and others have found that males in several species of the tanager genus Ramphocelus use microstructures in their feathers to manipulate light, creating the appearance of deeper saturation without the birds necessarily having to maintain a carotenoid-rich diet. These findings suggest that ____.`;
  console.log('FIXED bbpt1_RW_15 [passage]: reconstructed');
  fixed++;
}

// bbpt1_RW_17: "When external forces are applied to common glass made from silicates, . energy" -> remove stray period+space; "] fractures" -> "fractures"; "chemical___" -> "chemical ____"; "=nglish" -> "English"
fix('bbpt1_RW_17', 'passage', 'silicates, . energy', 'silicates, energy');
fix('bbpt1_RW_17', 'passage', 'minuscule , defects', 'minuscule defects');
fix('bbpt1_RW_17', 'passage', 'resulting in ] fractures', 'resulting in fractures');
fix('bbpt1_RW_17', 'passage', 'the chemical___', 'the chemical ____');
fix('bbpt1_RW_17', 'text', 'Standard =nglish', 'Standard English');

// bbpt1_RW_18: "to , capture" -> "to capture"; "fog- ] shrouded" -> "fog-shrouded"; "triangle representing the mountain itself___" -> "triangle representing the mountain itself ____"; "=nglish" -> "English"
fix('bbpt1_RW_18', 'passage', 'worked to , capture', 'worked to capture');
fix('bbpt1_RW_18', 'passage', 'fog- ] shrouded', 'fog-shrouded');
fix('bbpt1_RW_18', 'passage', 'mountain itself___', 'mountain itself ____');
fix('bbpt1_RW_18', 'text', 'Standard =nglish', 'Standard English');

// bbpt1_RW_19: "guard cells , surrounding" -> "guard cells surrounding"; "swell with ] water" -> "swell with water"; "plant cell____" -> "plant cell ____"
fix('bbpt1_RW_19', 'passage', 'guard cells , surrounding', 'guard cells surrounding');
fix('bbpt1_RW_19', 'passage', 'swell with ] water', 'swell with water');
fix('bbpt1_RW_19', 'passage', 'plant cell____', 'plant cell ____');
fix('bbpt1_RW_19', 'text', 'Standard =nglish', 'Standard English');

// bbpt1_RW_21: "interred , near" -> "interred near"; "Qin Shi ] Huang" -> "Qin Shi Huang"; "____—sunique" -> "____ unique"
fix('bbpt1_RW_21', 'passage', 'interred , near', 'interred near');
fix('bbpt1_RW_21', 'passage', 'Qin Shi ] Huang', 'Qin Shi Huang');
fix('bbpt1_RW_21', 'passage', '____—sunique', '____ unique');
fix('bbpt1_RW_21', 'text', 'Standard =nglish', 'Standard English');

// bbpt1_RW_22: "to , help" -> "to help"; "complex ] equations" -> "complex equations"; "more than just___" -> "more than just ____"
fix('bbpt1_RW_22', 'passage', 'to , help', 'to help');
fix('bbpt1_RW_22', 'passage', 'complex ] equations', 'complex equations');
fix('bbpt1_RW_22', 'passage', 'more than just___', 'more than just ____');
fix('bbpt1_RW_22', 'text', 'Standard =nglish', 'Standard English');

// bbpt1_RW_23: "broadly , speaking" -> "broadly speaking"; "Sun's activity. the Sun" -> "Sun's activity. The Sun"
fix('bbpt1_RW_23', 'passage', 'broadly , speaking,', 'broadly speaking,');
fix('bbpt1_RW_23', 'passage', "Sun's activity. the Sun", "Sun's activity. The Sun");

// bbpt1_RW_24: "concerned that , the" -> "concerned that the"
fix('bbpt1_RW_24', 'passage', 'concerned that , the', 'concerned that the');

// bbpt1_RW_26: "has qq taken" -> "has taken"
fix('bbpt1_RW_26', 'passage', 'has qq taken', 'has taken');

// bbpt2_RW_2: "Cole's his two passions" -> "Cole's ____ his two passions" (blank already added earlier but check)
// bbpt2_RW_4: "Hierochloe , odorata" -> "Hierochloe odorata"
fix('bbpt2_RW_4', 'passage', 'Hierochloe , odorata,', 'Hierochloe odorata,');

// bbpt2_RW_5: "= oO] posited" -> "posited"; "crystal d consisting" -> "crystal consisting"; "ina a honeycomb" -> "in a honeycomb"; "The so- * called" -> "The so-called"; "remained ( largely" -> "remained largely"
fix('bbpt2_RW_5', 'passage', '= oO] posited', 'posited');
fix('bbpt2_RW_5', 'passage', 'crystal d consisting', 'crystal consisting');
fix('bbpt2_RW_5', 'passage', 'ina a honeycomb', 'in a honeycomb');
fix('bbpt2_RW_5', 'passage', 'The so- * called', 'The so-called');
fix('bbpt2_RW_5', 'passage', 'remained ( largely', 'remained largely');

// bbpt2_RW_6: "bones were___" -> "bones were ____"
fix('bbpt2_RW_6', 'passage', 'bones were___', 'bones were ____');

// bbpt2_RW_7: heavy OCR - reconstruct
const q27 = findQ('bbpt2_RW_7');
if (q27) {
  q27.passage = `For many years, the only existing fossil evidence of mixopterid eurypterids—an extinct family of large aquatic arthropods known as sea scorpions and related to modern arachnids and horseshoe crabs—came from four species living on the paleocontinent of Laurussia. In a discovery that expands our understanding of the geographical distribution of mixopterids, paleontologist Bo Wang and others have identified fossilized remains of a new mixopterid species, Terropterus xiushanensis, that lived over 400 million years ago on the paleocontinent of Gondwana.`;
  console.log('FIXED bbpt2_RW_7 [passage]: reconstructed');
  fixed++;
}

// bbpt2_RW_11: "their primary a) = food" -> "their primary food"
fix('bbpt2_RW_11', 'passage', 'their primary a) = food', 'their primary food');

// bbpt2_RW_16: "less than a , pound" -> "less than a pound"; "700 pounds— ] that" -> "700 pounds—that"; "Racetrack-like trails inthe" -> "Racetrack-like trails in the"
fix('bbpt2_RW_16', 'passage', 'less than a , pound', 'less than a pound');
fix('bbpt2_RW_16', 'passage', '700 pounds— ] that', '700 pounds—that');
fix('bbpt2_RW_16', 'passage', 'trails inthe', 'trails in the');
fix('bbpt2_RW_16', 'text', 'Standard =nglish', 'Standard English');

// bbpt2_RW_19: "human , faces" -> "human faces"; "so intricate ] that" -> "so intricate that"; "tobe___" -> "to be ____"
fix('bbpt2_RW_19', 'passage', 'human , faces,', 'human faces,');
fix('bbpt2_RW_19', 'passage', 'so intricate ] that', 'so intricate that');
fix('bbpt2_RW_19', 'passage', 'tobe___', 'to be ____');
fix('bbpt2_RW_19', 'text', 'Standard =nglish', 'Standard English');

// bbpt2_RW_23: "sister-in-law , Kay" -> "sister-in-law Kay"; "repurpose ] the" -> "repurpose the"; "Zufall_" -> "Zufall also suggested"
fix('bbpt2_RW_23', 'passage', 'sister-in-law , Kay', 'sister-in-law Kay');
fix('bbpt2_RW_23', 'passage', 'repurpose ] the', 'repurpose the');
fix('bbpt2_RW_23', 'passage', 'In addition, Zufall_', 'In addition, Zufall ____');
fix('bbpt2_RW_23', 'text', 'Standard =nglish', 'Standard English');

// bbpt2_RW_24: "lines since the 1920s, when" keep; "markings ever since. archaeologists'" -> "markings ever since. Archaeologists'"
fix('bbpt2_RW_24', 'passage', 'markings ever since. archaeologists\'', 'markings ever since. Archaeologists\'');
fix('bbpt2_RW_24', 'passage', ', Archaeologists', '. Archaeologists');

// bbpt3_RW_1: "are__—s sweetgrass" -> "are ____ sweetgrass"; "Gullah , technique" -> "Gullah technique"
fix('bbpt3_RW_1', 'passage', 'are__—s sweetgrass', 'are ____ sweetgrass');
fix('bbpt3_RW_1', 'passage', 'Gullah , technique', 'Gullah technique');

// bbpt3_RW_3: "but his , influence" -> "but his influence"; "hardly __ Spain" -> "hardly ____ Spain"
fix('bbpt3_RW_3', 'passage', 'but his , influence', 'but his influence');
fix('bbpt3_RW_3', 'passage', 'hardly __ Spain', 'hardly ____ Spain');

// bbpt3_RW_5: "7 Drowne" -> "Drowne"
fix('bbpt3_RW_5', 'passage', '7 Drowne,', 'Drowne,');

// bbpt3_RW_6: keep [Manhattan] as it's a legitimate editorial note; "keel [s] large" -> "keel large"
fix('bbpt3_RW_6', 'passage', 'keel [s] large', 'keel large');

// bbpt3_RW_7: keep [Redding] and [he] as they are editorial clarifications in the original
// bbpt3_RW_8: "rf = their voices" -> "their voices"; "two speakers spaced far apart. Cats" keep
fix('bbpt3_RW_8', 'passage', 'rf = their voices', 'their voices');
fix('bbpt3_RW_8', 'passage', 'from two speakers spaced far apart : in', 'from two speakers spaced far apart. In');
fix('bbpt3_RW_8', 'passage', 'Saho Takagi { and', 'Saho Takagi and');

// bbpt3_RW_9: heavy OCR damage - reconstruct
const q39 = findQ('bbpt3_RW_9');
if (q39) {
  q39.passage = `Text 1\nEcologists have long wondered how thousands of microscopic phytoplankton species can live together near ocean surfaces competing for the same resources. According to conventional wisdom, one species should emerge after outcompeting the rest. So why do so many species remain? Ecologists' many efforts to explain this phenomenon have not uncovered a satisfactory explanation.\n\nText 2\nEcologist Michael Behrenfeld and colleagues have connected phytoplankton's diversity to their microscopic size. Because these organisms are so tiny, they are spaced relatively far apart from each other in ocean water and, moreover, experience that water as a relatively dense substance. This in turn makes it hard for them to move around and interact with one another. Therefore, says Behrenfeld's team, direct competition among phytoplankton probably happens much less than previously thought.`;
  console.log('FIXED bbpt3_RW_9 [passage]: reconstructed');
  fixed++;
}

// bbpt3_RW_10: "Lene The following" -> "The following"
fix('bbpt3_RW_10', 'passage', 'Lene The following', 'The following');

// bbpt3_RW_18: "hills around Hot __ collect" -> "hills around Hot Springs—to collect" (answer C is "Springs—to")
fix('bbpt3_RW_18', 'passage', 'hills around Hot __ collect', 'hills around Hot Springs—to collect');

// bbpt3_RW_19: "godfather _____" -> "godfather ____"
fix('bbpt3_RW_19', 'passage', 'godfather _____', 'godfather ____');

// bbpt3_RW_20: "tasting ______" -> "tasting ____"
fix('bbpt3_RW_20', 'passage', 'tasting ______', 'tasting ____');

// bbpt3_RW_22: "Earth's__" -> "Earth's ____"
fix('bbpt3_RW_22', 'passage', "Earth's__", "Earth's ____");

// bbpt4_RW_11: "temperature ina variety" -> "temperature in a variety"
fix('bbpt4_RW_11', 'passage', 'temperature ina variety', 'temperature in a variety');

// bbpt4_RW_14: "Mo While attending" -> "While attending"
fix('bbpt4_RW_14', 'passage', 'Mo While attending', 'While attending');

// bbpt4_RW_15: "temple___" -> "temple ____"
fix('bbpt4_RW_15', 'passage', 'temple___', 'temple ____');

// bbpt4_RW_16: "is the j most" -> "is the most"
fix('bbpt4_RW_16', 'passage', 'is the j most', 'is the most');

// bbpt4_RW_17: "capture its__" -> "capture its ____"
fix('bbpt4_RW_17', 'passage', 'capture its__', 'capture its ____');

// bbpt4_RW_18: "Laboratory ___" -> "Laboratory ____"
fix('bbpt4_RW_18', 'passage', 'Laboratory ___', 'Laboratory ____');

// bbpt4_RW_21: "ancient___" -> "ancient ____"
fix('bbpt4_RW_21', 'passage', 'ancient___', 'ancient ____');

// bbpt4_RW_22: "film that___—" -> "film that ____"
fix('bbpt4_RW_22', 'passage', 'film that___—', 'film that ____');

// bbpt4_RW_23: "plant _____" -> "plant ____"
fix('bbpt4_RW_23', 'passage', 'plant _____', 'plant ____');

// bbpt4_RW_25: "notes: ' •" -> "notes:\n•"
fix('bbpt4_RW_25', 'passage', "notes: ' •", 'notes:\n•');

// bbpt4_RW_5: heavy OCR - reconstruct
const q45 = findQ('bbpt4_RW_5');
if (q45) {
  q45.passage = `The following text is adapted from Indian Boyhood, a 1902 memoir by Ohiyesa (Charles A. Eastman), a Santee Dakota writer. Ohiyesa recalls how the women in his tribe harvested maple sap during his childhood.\n\nNow the women began to test the trees—moving leisurely among them, axe in hand, and striking a single quick blow, to see if the sap would appear. The trees, like people, have their individual characters; some were ready to yield up their life-blood, while others were more reluctant. Now one of the birchen buckets was set under each tree, and a hardwood chip driven deep into the cut which the axe had made. From the corners of this cut, first drop by drop, then more freely—the sap trickled into the little dishes.`;
  console.log('FIXED bbpt4_RW_5 [passage]: reconstructed');
  fixed++;
}

// bbpt4_RW_6: "I went on" is correct start; passage is fine
// bbpt4_RW_9: "Lene Text 1" -> "Text 1"; "as skin." -> "such as skin."; "cut it three" -> "cut into three"; "Resear are" -> "Researchers are"; "they'r making" -> "they're making"; "disco is" -> "discovery is"; "gene fo1" -> "gene for"; "pan worms" -> "panther worms"; "the gene. functions" -> "the gene functions"
fix('bbpt4_RW_9', 'passage', 'Lene Text 1', 'Text 1');
fix('bbpt4_RW_9', 'passage', 'regenerate some parts of their bodies, as skin.', 'regenerate some parts of their bodies, such as skin.');
fix('bbpt4_RW_9', 'passage', 'when a three-banded panther worm is cut it three pieces', 'when a three-banded panther worm is cut into three pieces');
fix('bbpt4_RW_9', 'passage', 'Resear are investigating', 'Researchers are investigating');
fix('bbpt4_RW_9', 'passage', "they'r making", "they're making");
fix('bbpt4_RW_9', 'passage', 'An especially promising disco is', 'An especially promising discovery is');
fix('bbpt4_RW_9', 'passage', 'a gene fo1 growth response', 'a gene for early growth response');
fix('bbpt4_RW_9', 'passage', 'pan worms, like humans,', 'panther worms, like humans,');
fix('bbpt4_RW_9', 'passage', 'the gene. functions very differently', 'the gene functions very differently');
fix('bbpt4_RW_9', 'passage', 'in pan worms.', 'in panther worms.');
fix('bbpt4_RW_9', 'passage', 'in panther worms, it caused', 'in panther worms, it caused');

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nPart 1 fixes:', fixed);
