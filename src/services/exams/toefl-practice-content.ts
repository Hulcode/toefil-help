import { TOEFL_PRACTICE_QUESTION_COUNTS } from "./toefl-blueprint";

export type PracticeSkill = "READING" | "LISTENING" | "WRITING" | "SPEAKING";
export type PracticeQuestionType =
  | "COMPLETE_THE_WORDS" | "READ_IN_DAILY_LIFE" | "READ_ACADEMIC_PASSAGE"
  | "CHOOSE_A_RESPONSE" | "CONVERSATION" | "ANNOUNCEMENT" | "ACADEMIC_TALK"
  | "BUILD_A_SENTENCE" | "WRITE_AN_EMAIL" | "ACADEMIC_DISCUSSION"
  | "LISTEN_AND_REPEAT" | "TAKE_AN_INTERVIEW";

export type PracticeQuestion = {
  id: string;
  skill: PracticeSkill;
  questionType: PracticeQuestionType;
  prompt: string;
  instructions: string;
  explanation: string | null;
  passageId?: string;
  audioId?: string;
  options?: string[];
  correctOptionIndex?: number;
  metadata: Record<string, unknown>;
};

export type AudioItem = {
  id: string;
  title: string;
  segments: Array<{ speaker: string; text: string }>;
};

export const audioItems: AudioItem[] = [
  { id: "response-library", title: "Choose a Response: Library Study Room", segments: [{ speaker: "Maya", text: "Do you know if the library study rooms are available this afternoon?" }] },
  { id: "response-bus", title: "Choose a Response: Campus Bus", segments: [{ speaker: "Jordan", text: "I missed the campus bus. How often does it come?" }] },
  { id: "response-lab", title: "Choose a Response: Lab Meeting", segments: [{ speaker: "Maya", text: "Could we move our lab meeting to Thursday morning?" }] },
  { id: "response-cafe", title: "Choose a Response: Campus Café", segments: [{ speaker: "Jordan", text: "The café is unusually crowded today, isn't it?" }] },
  { id: "response-book", title: "Choose a Response: Bookstore", segments: [{ speaker: "Maya", text: "I need the course reader, but the bookstore is out of copies." }] },
  { id: "response-office", title: "Choose a Response: Office Hours", segments: [{ speaker: "Jordan", text: "Professor Chen's office hours overlap with my chemistry class." }] },
  { id: "response-printer", title: "Choose a Response: Printer", segments: [{ speaker: "Maya", text: "The printer stopped halfway through my article." }] },
  { id: "response-weather", title: "Choose a Response: Weather", segments: [{ speaker: "Jordan", text: "I heard the outdoor concert may be canceled because of the rain." }] },
  {
    id: "conversation-room",
    title: "Conversation: Reserving a Study Room",
    segments: [
      { speaker: "Maya", text: "Hi, I'm trying to reserve a room for my language exchange group." },
      { speaker: "Librarian", text: "The small group rooms are on the second floor. Room 204 is free after four thirty." },
      { speaker: "Maya", text: "Great. Can I reserve it here?" },
      { speaker: "Librarian", text: "Use the library app. You can book up to two hours, and pick up the key card at this desk." },
      { speaker: "Maya", text: "I'll book it for an hour and a half. Thanks." },
    ],
  },
  {
    id: "conversation-fieldwork",
    title: "Conversation: Fieldwork Planning",
    segments: [
      { speaker: "Eli", text: "Are you still collecting water samples for the ecology project on Saturday?" },
      { speaker: "Nora", text: "Yes, but the forecast says rain. We should meet at the east entrance instead of the river path." },
      { speaker: "Eli", text: "That works. Do we have enough sample bottles?" },
      { speaker: "Nora", text: "I borrowed six from the teaching lab. Please bring the measuring tape and your field notebook." },
      { speaker: "Eli", text: "I'll bring both. Let's meet at eight fifteen." },
    ],
  },
  {
    id: "conversation-printing",
    title: "Conversation: Printing a Poster",
    segments: [
      { speaker: "Sam", text: "The poster printer says my file is too large. The presentation is tomorrow." },
      { speaker: "Technician", text: "The image resolution is higher than this printer needs. Export it at one hundred fifty dots per inch." },
      { speaker: "Sam", text: "Will that make the text look blurry?" },
      { speaker: "Technician", text: "No, keep the text as vector shapes. Only the photographs need to be compressed." },
      { speaker: "Sam", text: "I'll revise the file and send a test page first." },
    ],
  },
  {
    id: "announcement-registration",
    title: "Announcement: Research Workshop",
    segments: [
      { speaker: "Narrator", text: "The Office of Undergraduate Research will hold its annual project workshop next Wednesday in the North Hall auditorium." },
      { speaker: "Narrator", text: "The program begins at one o'clock and includes short demonstrations on finding research mentors and preparing a project proposal." },
      { speaker: "Narrator", text: "Students should register online by Monday because seating is limited. A light lunch will be available after the final session." },
    ],
  },
  {
    id: "announcement-transit",
    title: "Announcement: Evening Shuttle",
    segments: [
      { speaker: "Narrator", text: "Beginning tonight, the evening shuttle will use the west campus loop while maintenance crews repair the central road." },
      { speaker: "Narrator", text: "The shuttle will stop outside the gym and the residence hall, but it will not serve the library entrance." },
      { speaker: "Narrator", text: "The temporary route is expected to last through Friday. Please allow an extra ten minutes for your trip." },
    ],
  },
  {
    id: "announcement-greenhouse",
    title: "Announcement: Greenhouse Access",
    segments: [
      { speaker: "Narrator", text: "The biology department greenhouse will be closed to visitors this Thursday morning for a scheduled safety inspection." },
      { speaker: "Narrator", text: "Regular student access will resume at one thirty in the afternoon. Classes scheduled before noon will meet in Science Hall room 118." },
      { speaker: "Narrator", text: "Students who need plant materials for a lab should contact the greenhouse assistant by Wednesday." },
    ],
  },
  {
    id: "talk-bees",
    title: "Academic Talk: Urban Bees",
    segments: [
      { speaker: "Professor Lee", text: "Today we will examine why some native bee populations thrive in cities. One useful measure is not simply the number of flowers, but the continuity of flowering plants across the season." },
      { speaker: "Professor Lee", text: "A rooftop garden may provide abundant blossoms in June, yet offer little food in early spring. Researchers therefore compare gardens with nearby parks and roadside plantings, looking for a sequence of blooms from March through October." },
      { speaker: "Professor Lee", text: "Nesting sites matter as well. Many native species do not live in hives; they nest in bare soil or hollow stems. Excessive landscaping can remove these sites even when it makes a garden appear tidy." },
      { speaker: "Professor Lee", text: "A recent city project left several small patches of undisturbed ground beside a walking path. Bee counts rose there over two seasons. The result does not prove that the soil patches alone caused the increase, but it suggests that modest habitat changes can complement planting." },
      { speaker: "Professor Lee", text: "The practical lesson is to plan for resources throughout the year and to evaluate more than one habitat feature. A single impressive flower bed is not a substitute for a connected, varied landscape." },
    ],
  },
  {
    id: "talk-mapping",
    title: "Academic Talk: Mapping Ancient Trade",
    segments: [
      { speaker: "Professor Rivera", text: "Archaeologists studying ancient trade rarely find a written record that describes every exchange. Instead, they compare materials found at several sites." },
      { speaker: "Professor Rivera", text: "For example, a volcanic glass called obsidian can often be matched to a particular geological source. If tools made from one source appear hundreds of kilometers away, researchers can infer that the material moved through a network." },
      { speaker: "Professor Rivera", text: "That movement does not automatically tell us who carried it or whether the exchange was direct. A coastal community might pass the glass inland through several trading partners." },
      { speaker: "Professor Rivera", text: "Researchers combine chemical analysis with the shape and age of artifacts. Similar tools from different centuries could reflect separate exchanges, so dating is essential." },
      { speaker: "Professor Rivera", text: "The evidence also has limits. Perishable goods such as food and cloth leave fewer traces than stone. As a result, surviving objects may exaggerate the importance of durable materials." },
      { speaker: "Professor Rivera", text: "The strongest account is therefore one that explains several kinds of evidence while remaining cautious about the details that cannot be observed directly." },
    ],
  },
  {
    id: "talk-sleep",
    title: "Academic Talk: Sleep and Memory",
    segments: [
      { speaker: "Professor Ahmed", text: "Researchers have long asked whether sleep merely rests the brain or actively changes what we remember. Experiments suggest that sleep can help stabilize newly learned information." },
      { speaker: "Professor Ahmed", text: "In one common design, participants learn a list of words and are tested either after a period of sleep or after an equal period awake. The sleeping group often retains more words, particularly when the test concerns the general pattern rather than every detail." },
      { speaker: "Professor Ahmed", text: "This does not mean that sleep creates a perfect recording. Memory remains selective, and people may remember the central idea while forgetting the exact order of examples." },
      { speaker: "Professor Ahmed", text: "A second finding concerns timing. A brief review before sleep may benefit retention, but staying awake all night to study usually harms attention the next day." },
      { speaker: "Professor Ahmed", text: "Scientists still debate which sleep stages contribute most to different kinds of learning. The evidence varies with the task, so a single explanation is unlikely to fit every memory." },
      { speaker: "Professor Ahmed", text: "For students, the reasonable conclusion is practical rather than magical: steady study and sufficient sleep support learning better than an exhausting last-minute session." },
    ],
  },
  { id: "repeat-01", title: "Listen and Repeat 1", segments: [{ speaker: "Narrator", text: "The library is beside the student center." }] },
  { id: "repeat-02", title: "Listen and Repeat 2", segments: [{ speaker: "Narrator", text: "The bus stop is across from the science building." }] },
  { id: "repeat-03", title: "Listen and Repeat 3", segments: [{ speaker: "Narrator", text: "Walk past the fountain to reach the library entrance." }] },
  { id: "repeat-04", title: "Listen and Repeat 4", segments: [{ speaker: "Narrator", text: "The student center café closes earlier on Friday afternoons." }] },
  { id: "repeat-05", title: "Listen and Repeat 5", segments: [{ speaker: "Narrator", text: "A visitor badge is required to enter the research laboratories." }] },
  { id: "repeat-06", title: "Listen and Repeat 6", segments: [{ speaker: "Narrator", text: "The campus bookstore is behind the lecture hall, along the marked path." }] },
  { id: "repeat-07", title: "Listen and Repeat 7", segments: [{ speaker: "Narrator", text: "Students who need accessible routes should use the level walkway connecting the bus stop, library, and student center." }] },
];

export const readingPassages = [
  {
    id: "toefl-reading-words-1",
    title: "River Research: Measuring a Changing Channel",
    content: "At the first station, the team placed a marker beside the water to record the river's width. [1] circula_____ through the channel carried fine sediment toward a shallow bend. At the second station, the bank contained a layer of [2] permea_____ gravel that allowed rainwater to pass underground. The field group used a digital sensor to [3] measu_____ the water's temperature every hour. After a storm, the researchers observed increased [4] runo_____ from nearby streets. These observations helped them estimate how quickly groundwater could [5] replen_____ the river during a dry month.",
  },
  {
    id: "toefl-reading-words-2",
    title: "How a Community Archive Preserves Local Records",
    content: "The town archive stores letters and maps in a room with carefully controlled [6] humid_____. Before cataloging a document, staff members [7] examin_____ its condition and note any tears. They use acid-free folders to [8] protec_____ fragile paper from further damage. A searchable database allows visitors to [9] locat_____ records by date or subject. When a document is especially delicate, the archive creates a digital [10] duplic_____ for researchers.",
  },
  {
    id: "toefl-reading-daily-1",
    title: "Library Equipment Notice",
    content: "Students in EDU 204 may borrow a fieldwork kit containing a voice recorder, a small tripod, and a clip-on microphone. Reserve a kit through the library website before 3 p.m. on the previous day. Pick it up at the media desk on the first floor; a ten-minute orientation is required for first-time borrowers. Kits must be returned by 6 p.m. Late returns incur a five-dollar charge for each hour. For an extension, email the media librarian before the due time. Only three kits are available, so reservations are confirmed in the order received.",
  },
  {
    id: "toefl-reading-daily-2",
    title: "Message from the Biology Lab Coordinator",
    content: "Hi everyone, our microscope room will be unavailable Tuesday morning while the ventilation system is tested. The Tuesday 9 a.m. lab will meet instead in Science Hall 214; the afternoon section remains in its usual room. Bring your printed data sheet, but leave the prepared slides in the cabinet because they have already been moved. If you cannot attend the alternate room, send me your measurements by 5 p.m. Tuesday. The make-up demonstration is Thursday at 2 p.m. in the greenhouse classroom. —Dr. Patel",
  },
  {
    id: "toefl-reading-daily-3",
    title: "Campus Text Exchange",
    content: "Nina: Is anyone going to the used-book exchange in the student center today? I have an ecology textbook to trade. Omar: It starts at noon, but the first half hour is for students who registered online. Nina: I registered last week. Should I bring cash? Omar: No, trades are free. The volunteer desk will give you a numbered ticket when you arrive. Nina: Great. I can get there at 12:15 after my seminar. Omar: Remember, they only accept books with the current course edition printed on the cover.",
  },
  {
    id: "toefl-reading-academic-1",
    title: "Restoring Urban Wetlands",
    content: "Urban wetlands are often treated as empty land awaiting development, but ecologists increasingly describe them as infrastructure. Wetlands slow storm water, trap some pollutants, and provide habitat within built areas. Their effectiveness depends on how water moves through the site, not simply on the visible area of standing water. In a compacted wetland, rain may run across the surface too quickly for soil and plants to retain it. Restoration projects therefore begin with measurements of elevation, soil texture, and the paths taken by water after storms. Some cities remove narrow concrete channels so that water can spread across a wider, planted basin. Native sedges and rushes are selected because their roots tolerate seasonal flooding and help hold soil in place. A project in the fictional city of Bellford illustrates the difficulty of evaluating results. Engineers expected its restored basin to reduce street flooding immediately. During the first year, however, two unusually intense storms overwhelmed the drains. Flood complaints did not decline, leading some residents to question the project. Later monitoring showed that the basin had stored water during ordinary storms and released it gradually. The largest events still exceeded its capacity, but the restoration reduced the frequency of smaller floods. Researchers also found lower concentrations of suspended soil downstream. These results did not establish that the basin removed every kind of pollutant; dissolved chemicals required separate testing. The Bellford team revised its public reports to distinguish flood frequency from flood severity. This distinction changed how residents interpreted the data. A wetland may reduce a common problem without preventing every extreme event, and judging it by the most dramatic storm alone would overlook its routine function. Long-term maintenance also proved essential. When litter blocked an inlet, water bypassed part of the basin. City crews added monthly inspections and invited neighborhood groups to report obstructions. The wetland did not operate without human care; rather, its design made water management possible with less dependence on pumps and concrete barriers. Ecologists now recommend comparing restored sites with nearby untreated locations over several seasons. Such comparisons help separate the effect of restoration from changes in rainfall or construction elsewhere in the watershed. They also reveal whether plants and soils continue to function as intended. A successful project is therefore not defined by a single photograph or a one-year flood record. It is evaluated through repeated measurements, clear limits, and evidence that the site provides useful services under ordinary conditions.",
  },
  {
    id: "toefl-reading-academic-2",
    title: "Pollinator Corridors in Agricultural Landscapes",
    content: "Many flowering crops depend on insects that move pollen between plants. Yet large agricultural fields can offer pollinators food only during a short flowering period. After the crop blooms, bees and other insects may have to travel far to find another source of nectar. Conservation planners have responded by proposing pollinator corridors: strips of flowering vegetation that connect fields with hedgerows, waterways, or uncultivated land. A corridor is not simply a narrow garden. Its value depends on plant diversity, the timing of blooms, and whether it connects habitats that insects can actually reach. Researchers in the fictional Pine Valley region tested two corridor designs. One contained a single fast-growing flower species that bloomed for several weeks. The other mixed native plants with staggered flowering times. During the first summer, both strips attracted many insects. In the following spring, however, the mixed corridor had more early-season visitors because some of its plants flowered before the crop was planted. The result suggested that a corridor's seasonal continuity may matter as much as its peak abundance. The team also compared insect counts inside the strips with counts in nearby crop rows. More insects in a corridor did not automatically produce a higher harvest. Some pollinators remained within the strip, while others visited crops. The researchers therefore measured fruit set as well as insect presence. In fields next to the mixed corridor, fruit set improved modestly for one crop but not for another. The difference may have reflected flower shape: a pollinator suited to one crop may be unable to reach nectar in a different flower. These findings caution against treating all pollinators as interchangeable. Farmers raised practical concerns about land and labor. A planted strip can occupy ground that might otherwise produce a crop, and it may require mowing or reseeding. The project found that placing corridors along field edges already difficult to cultivate reduced this trade-off. Local growers also helped select plants that would not become invasive weeds. Their participation improved maintenance and made the design more acceptable. The study did not show that corridors replace careful pesticide practices or preserve every species. Instead, it showed that connected, diverse plantings can supplement existing habitat when they are planned for local conditions. Follow-up work is needed to determine whether early increases in insect activity persist over many years. For now, the researchers advise measuring several outcomes separately: plant survival, insect visits, crop production, and maintenance costs. A corridor should be judged by the combination of these results, rather than by a high insect count from one sampling day.",
  },
];

type FactQuestion = { prompt: string; factIndex: number; explanation: string; answer?: string };

function factQuestions(
  prefix: string,
  skill: PracticeSkill,
  questionType: PracticeQuestionType,
  facts: string[],
  rows: FactQuestion[],
  attachment: { passageId?: string; audioId?: string } = {},
): PracticeQuestion[] {
  return rows.map((row, rowIndex) => {
    const correct = row.answer ?? facts[row.factIndex];
    const distractors: string[] = [];
    for (let offset = 0; distractors.length < 3; offset++) {
      const candidate = facts[(row.factIndex + rowIndex + offset + 1) % facts.length];
      if (candidate !== correct && !distractors.includes(candidate)) distractors.push(candidate);
    }
    const correctOptionIndex = (rowIndex * 3 + 1) % 4;
    const options = [...distractors];
    options.splice(correctOptionIndex, 0, correct);
    return {
      id: `${prefix}-${String(rowIndex + 1).padStart(2, "0")}`,
      skill,
      questionType,
      prompt: row.prompt,
      instructions: skill === "LISTENING" ? "Listen to the recording and choose the best answer." : "Choose the best answer based on the text.",
      explanation: row.explanation,
      ...attachment,
      options,
      correctOptionIndex,
      metadata: {},
    };
  });
}

function directQuestion(
  id: string,
  prompt: string,
  options: string[],
  correctOptionIndex: number,
  explanation: string,
  audioId: string,
): PracticeQuestion {
  const choices = [...options.slice(1)];
  choices.splice(correctOptionIndex, 0, options[0]);
  return {
    id,
    skill: "LISTENING",
    questionType: "CHOOSE_A_RESPONSE",
    prompt,
    instructions: "Listen to the spoken prompt and choose the most appropriate response.",
    explanation,
    audioId,
    options: choices,
    correctOptionIndex,
    metadata: {},
  };
}

const wordQuestions: Array<{ blank: number; answer: string; explanation: string }> = [
  { blank: 1, answer: "circulation", explanation: "Circulation describes the movement of water through the river channel." },
  { blank: 2, answer: "permeable", explanation: "Permeable gravel allows water to pass through it." },
  { blank: 3, answer: "measure", explanation: "A sensor measures temperature by recording its value." },
  { blank: 4, answer: "runoff", explanation: "Runoff is water that flows over land after rain." },
  { blank: 5, answer: "replenish", explanation: "Groundwater replenishes the river when it supplies water again." },
  { blank: 6, answer: "humidity", explanation: "Humidity is the amount of water vapor in the air." },
  { blank: 7, answer: "examine", explanation: "Archive staff examine a document to assess its physical condition." },
  { blank: 8, answer: "protect", explanation: "Acid-free folders protect paper from further deterioration." },
  { blank: 9, answer: "locate", explanation: "Visitors locate records by searching the archive database." },
  { blank: 10, answer: "duplicate", explanation: "A digital duplicate is a copy of the original document." },
];

const dailyGroups = [
  {
    id: "toefl-reading-daily-1",
    facts: [
      "Reserve a kit online before 3 p.m. on the previous day.",
      "Pick up the kit at the media desk on the library's first floor.",
      "The kit contains a voice recorder, a small tripod, and a clip-on microphone.",
      "First-time borrowers must complete a ten-minute orientation.",
      "Return the kit by 6 p.m. to avoid a late charge.",
      "The late charge is five dollars for every hour.",
      "Email the media librarian before the due time to request an extension.",
      "Reservations are confirmed in the order received because only three kits are available.",
    ],
    rows: [
      { prompt: "By when should a student reserve a fieldwork kit?", factIndex: 0, explanation: "The notice requires a reservation before 3 p.m. on the day before pickup." },
      { prompt: "What is one item included in the kit?", factIndex: 2, explanation: "The listed kit contents include a recorder, tripod, and clip-on microphone." },
      { prompt: "What should a first-time borrower do before using the kit?", factIndex: 3, explanation: "First-time borrowers need a short orientation at the media desk." },
      { prompt: "How can a borrower ask to keep the kit longer?", factIndex: 6, explanation: "The notice says to email the media librarian before the return deadline." },
    ],
  },
  {
    id: "toefl-reading-daily-2",
    facts: [
      "The microscope room is closed Tuesday morning for a ventilation test.",
      "The Tuesday 9 a.m. lab meets in Science Hall 214.",
      "The afternoon lab section stays in its regular room.",
      "Students should bring a printed data sheet.",
      "Prepared slides have already been moved and should be left in the cabinet.",
      "Students who cannot attend should send measurements by 5 p.m. Tuesday.",
      "A make-up demonstration takes place Thursday at 2 p.m.",
      "The make-up demonstration is in the greenhouse classroom.",
    ],
    rows: [
      { prompt: "Why will the microscope room be unavailable?", factIndex: 0, explanation: "The coordinator says the ventilation system is being tested." },
      { prompt: "Where will the Tuesday morning section meet?", factIndex: 1, explanation: "The 9 a.m. class has been moved to Science Hall 214." },
      { prompt: "What should students bring to the alternate room?", factIndex: 3, explanation: "Students are specifically asked to bring a printed data sheet." },
      { prompt: "When is the make-up demonstration?", factIndex: 6, explanation: "The message schedules it for Thursday at 2 p.m." },
    ],
  },
  {
    id: "toefl-reading-daily-3",
    facts: [
      "The used-book exchange is held in the student center.",
      "The exchange begins at noon.",
      "The first half hour is reserved for students who registered online.",
      "Trades are free, so participants do not need cash.",
      "The volunteer desk gives each visitor a numbered ticket.",
      "Nina plans to arrive at 12:15 after her seminar.",
      "Only the current course edition is accepted.",
      "The current edition must be printed on the book's cover.",
    ],
    rows: [
      { prompt: "Who may use the exchange during its first half hour?", factIndex: 2, explanation: "The first thirty minutes are set aside for students with online registration." },
      { prompt: "What does a visitor receive at the desk?", factIndex: 4, explanation: "A volunteer gives each participant a numbered ticket." },
      { prompt: "Why does Nina expect to arrive at 12:15?", factIndex: 5, explanation: "She plans to come after finishing her seminar." },
      { prompt: "What condition must a book meet to be traded?", factIndex: 6, explanation: "The exchange accepts only the current course edition." },
    ],
  },
];

const wetlandFacts = [
  "Wetlands can slow storm water and trap some pollutants.",
  "A wetland's effectiveness depends on how water moves through the site.",
  "Compacted soil can let rainwater cross the surface too quickly.",
  "Restoration teams measure elevation, soil texture, and post-storm water paths.",
  "Some cities replace narrow concrete channels with wider planted basins.",
  "Native sedges and rushes tolerate seasonal flooding and help hold soil.",
  "The Bellford project was expected to reduce street flooding.",
  "Two intense storms in Bellford's first year overwhelmed the drains.",
  "Monitoring later found that the basin stored ordinary storm water and released it gradually.",
  "The basin reduced smaller floods but could not prevent every extreme event.",
  "Researchers found lower concentrations of suspended soil downstream.",
  "Dissolved chemicals required separate testing.",
  "Public reports distinguished flood frequency from flood severity.",
  "Litter blocking an inlet caused water to bypass part of the basin.",
  "Monthly inspections and neighborhood reports helped maintain the wetland.",
  "Researchers compare restored sites with untreated locations over several seasons.",
];

const wetlandRows: FactQuestion[] = [
  { prompt: "According to the passage, what is one service urban wetlands can provide?", factIndex: 0, explanation: "The passage lists slowing storm water and trapping some pollutants as wetland services." },
  { prompt: "What determines a wetland's effectiveness more than the visible area of standing water?", factIndex: 1, explanation: "Water movement through the site is central to its function." },
  { prompt: "In the passage, what does \"compacted\" most nearly mean?", factIndex: 2, answer: "Pressed tightly together.", explanation: "Compacted soil is densely pressed, which can limit water from entering it." },
  { prompt: "Which measurements are collected at the start of restoration?", factIndex: 3, explanation: "Teams measure elevation, soil texture, and water paths after storms." },
  { prompt: "What change did some cities make to concrete channels?", factIndex: 4, explanation: "They removed narrow channels so water could spread through planted basins." },
  { prompt: "Why are native sedges and rushes selected?", factIndex: 5, explanation: "Their roots withstand seasonal flooding and help stabilize soil." },
  { prompt: "What did Bellford engineers initially expect the project to do?", factIndex: 6, explanation: "They expected the restored basin to reduce street flooding." },
  { prompt: "Why did some residents question the project during its first year?", factIndex: 7, explanation: "Two unusually intense storms overwhelmed the drains, and complaints continued." },
  { prompt: "What did later monitoring show about ordinary storms?", factIndex: 8, explanation: "The basin stored water and released it gradually during ordinary storms." },
  { prompt: "What can be inferred about the basin's usefulness during very intense storms?", factIndex: 9, answer: "Its effectiveness should be judged across ordinary events as well as extreme ones.", explanation: "The basin reduced common floods but could not prevent every extreme event, so one severe storm does not describe its full performance." },
  { prompt: "Which downstream change did researchers observe?", factIndex: 10, explanation: "They measured lower concentrations of suspended soil downstream." },
  { prompt: "Why were additional tests needed for dissolved chemicals?", factIndex: 11, explanation: "The evidence about suspended soil did not establish the basin's effect on dissolved chemicals." },
  { prompt: "Why does the author explain the difference between flood frequency and severity?", factIndex: 12, answer: "To clarify why fewer routine floods can occur even if a severe storm still causes flooding.", explanation: "The distinction helps readers interpret the project's results without assuming that one extreme event means the basin had no benefit." },
  { prompt: "How is the Bellford example used to organize the passage?", factIndex: 13, answer: "It illustrates initial difficulties, later measurements, and the need for continued maintenance.", explanation: "The passage follows the project from early criticism through evidence and practical upkeep." },
];

const corridorFacts = [
  "Some crops depend on insects to move pollen between plants.",
  "Large fields may offer food only during a crop's short flowering period.",
  "A corridor can connect fields with hedgerows, waterways, or uncultivated land.",
  "A corridor's value depends on plant diversity, bloom timing, and habitat access.",
  "The Pine Valley team compared a single-species strip with a mixed native planting.",
  "Both corridor designs attracted many insects during the first summer.",
  "The mixed corridor had more early-season visitors the following spring.",
  "Staggered flowering may provide seasonal continuity.",
  "More insects in a corridor did not automatically increase a crop's harvest.",
  "The researchers measured fruit set as well as insect presence.",
  "Fruit set improved modestly for one crop beside the mixed corridor, but not another.",
  "A pollinator able to visit one flower may not reach nectar in another flower.",
  "Planting strips can occupy land and require mowing or reseeding.",
  "Using difficult-to-cultivate field edges reduced the land trade-off.",
  "Growers helped choose plants that would not become invasive weeds.",
  "The researchers recommend measuring plant survival, visits, production, and maintenance costs.",
];

const corridorRows: FactQuestion[] = [
  { prompt: "Why do some flowering crops need pollinators?", factIndex: 0, explanation: "Pollinators move pollen between plants, which some crops depend on." },
  { prompt: "What limitation can large fields create for pollinators?", factIndex: 1, explanation: "Food may be available only during the crop's brief flowering period." },
  { prompt: "What does a pollinator corridor connect?", factIndex: 2, explanation: "It links fields with habitats such as hedgerows, waterways, or uncultivated land." },
  { prompt: "Which factors help determine whether a corridor is useful?", factIndex: 3, explanation: "The passage identifies diversity, bloom timing, and reachable connected habitats." },
  { prompt: "How did the two Pine Valley corridor designs differ?", factIndex: 4, explanation: "One used a single fast-growing species; the other mixed native plants with staggered blooms." },
  { prompt: "What happened in the first summer of the trial?", factIndex: 5, explanation: "Both strips attracted many insects during the first summer." },
  { prompt: "Which design attracted more early-season visitors the next spring?", factIndex: 6, explanation: "The mixed corridor had more visitors because some plants flowered before the crop." },
  { prompt: "What may seasonal continuity provide?", factIndex: 7, explanation: "Staggered blooms can make food available over a longer part of the year." },
  { prompt: "What can be inferred from the researchers measuring fruit set as well as insect visits?", factIndex: 8, answer: "They wanted to test whether insect activity produced a practical benefit for crops.", explanation: "Fruit set indicates crop outcomes, while insect counts alone show only pollinator presence." },
  { prompt: "What did the researchers find about the two crops?", factIndex: 10, explanation: "Fruit set rose modestly for one crop but not for the other." },
  { prompt: "What could explain why a pollinator helps one crop but not another?", factIndex: 11, explanation: "Flower shape may prevent an insect from reaching nectar in some flowers." },
  { prompt: "In the passage, what does the trade-off for farmers refer to?", factIndex: 12, answer: "Balancing habitat planting against the use of land for crop production.", explanation: "A planted strip may support pollinators but occupy land that could otherwise grow crops." },
  { prompt: "Why did growers help choose plants for the corridors?", factIndex: 14, answer: "To avoid invasive plants and make the corridor easier for local farmers to maintain.", explanation: "Grower participation helped prevent invasive weeds and increased acceptance of the project." },
  { prompt: "How does the passage organize its discussion of corridor research?", factIndex: 15, answer: "It compares designs, examines results and limits, then offers practical evaluation advice.", explanation: "The passage moves from the trial setup to crop outcomes and limitations, ending with recommendations." },
];

const completeWordQuestions: PracticeQuestion[] = wordQuestions.map((item, index) => ({
  id: `toefl-reading-cw-${String(index + 1).padStart(2, "0")}`,
  skill: "READING",
  questionType: "COMPLETE_THE_WORDS",
  prompt: `Type the complete word for blank ${item.blank}.`,
  instructions: "Use the passage to complete the word, including its missing ending.",
  explanation: item.explanation,
  passageId: item.blank <= 5 ? "toefl-reading-words-1" : "toefl-reading-words-2",
  metadata: { answerKey: item.answer },
}));

const dailyQuestions = dailyGroups.flatMap((group) => factQuestions(
  group.id,
  "READING",
  "READ_IN_DAILY_LIFE",
  group.facts,
  group.rows,
  { passageId: group.id },
));

const wetlandQuestions = factQuestions(
  "toefl-reading-wetland",
  "READING",
  "READ_ACADEMIC_PASSAGE",
  wetlandFacts,
  wetlandRows,
  { passageId: "toefl-reading-academic-1" },
);

const corridorQuestions = factQuestions(
  "toefl-reading-corridor",
  "READING",
  "READ_ACADEMIC_PASSAGE",
  corridorFacts,
  corridorRows,
  { passageId: "toefl-reading-academic-2" },
);

const choiceResponseData: Array<{
  id: string; options: string[]; answer: number; explanation: string;
  prompt: string;
}> = [
  { id: "response-library", prompt: "What is the best way to find an available study room?", options: ["You can check the library app for open rooms.", "I returned the book last week.", "The library closes at midnight every day.", "I prefer studying in the cafeteria."], answer: 2, explanation: "Checking the app directly helps the speaker find room availability." },
  { id: "response-bus", prompt: "What information would answer the speaker's question?", options: ["It usually arrives every fifteen minutes.", "The bus driver is taking a chemistry class.", "I left my umbrella on the bus.", "You should reserve a study room."], answer: 0, explanation: "The question asks for the shuttle's frequency, so a schedule is the relevant response." },
  { id: "response-lab", prompt: "How should the listener respond to the proposed meeting time?", options: ["Thursday morning is fine; I have no class then.", "The laboratory samples are stored in the freezer.", "I met the professor last Thursday.", "We should order lunch for the group."], answer: 3, explanation: "The speaker proposes a time, and this response confirms availability." },
  { id: "response-cafe", prompt: "Which response best acknowledges the speaker's observation?", options: ["Yes, the line reaches almost to the entrance.", "The café sells notebooks near the register.", "I submitted my essay yesterday.", "The afternoon lecture was canceled."], answer: 1, explanation: "This response naturally agrees with the observation about the crowd." },
  { id: "response-book", prompt: "What is a useful suggestion for the speaker?", options: ["You could ask whether the instructor has a digital copy.", "The bookstore closes at six on Saturday.", "I bought a sandwich at the café.", "The course begins in September."], answer: 2, explanation: "Asking the instructor about a digital copy is a practical response to unavailable materials." },
  { id: "response-office", prompt: "What could the speaker do about the scheduling conflict?", options: ["You might ask whether the professor can meet at another time.", "The chemistry building has three floors.", "Office hours are printed in the textbook.", "I have never taken chemistry."], answer: 3, explanation: "The suggested action addresses the scheduling conflict." },
  { id: "response-printer", prompt: "What should the listener suggest?", options: ["Try clearing the jam and printing the remaining pages again.", "The article was published in a journal.", "I borrowed a laptop from my roommate.", "The printer is next to the bookstore."], answer: 1, explanation: "The response offers a relevant way to handle a printer interruption." },
  { id: "response-weather", prompt: "What might happen to the concert if it continues to rain?", options: ["They may move it indoors if the rain continues.", "The concert started before I arrived.", "I bought a new pair of shoes.", "The weather station is on the roof."], answer: 0, explanation: "Moving the concert indoors is a plausible response to possible rain cancellation." },
];

const conversationGroups = [
  {
    id: "conversation-room",
    facts: ["Room 204 is free after 4:30.", "The small group rooms are on the second floor.", "Reservations are made through the library app.", "A room may be booked for up to two hours.", "The key card is picked up at the library desk."],
    rows: [
      { prompt: "When is room 204 available?", factIndex: 0, explanation: "The librarian says room 204 is free after 4:30." },
      { prompt: "Where are the small group rooms?", factIndex: 1, explanation: "They are located on the second floor." },
      { prompt: "How does Maya make the reservation?", factIndex: 2, explanation: "The librarian directs her to use the library app." },
      { prompt: "Where will Maya collect the key card?", factIndex: 4, explanation: "The key card is collected at the library desk." },
    ],
  },
  {
    id: "conversation-fieldwork",
    facts: ["The students plan to collect water samples on Saturday.", "They will meet at the east entrance because rain is forecast.", "Nora borrowed six sample bottles from the teaching lab.", "Eli should bring a measuring tape and field notebook.", "They plan to meet at 8:15."],
    rows: [
      { prompt: "What will the students do on Saturday?", factIndex: 0, explanation: "They are collecting water samples for an ecology project." },
      { prompt: "Why will they meet at the east entrance?", factIndex: 1, explanation: "Rain is forecast, so they avoid meeting beside the river path." },
      { prompt: "How many sample bottles are available?", factIndex: 2, explanation: "Nora borrowed six bottles from the teaching lab." },
      { prompt: "What time will they meet?", factIndex: 4, explanation: "Eli and Nora agree to meet at 8:15." },
    ],
  },
  {
    id: "conversation-printing",
    facts: ["Sam's poster file is too large for the printer.", "The technician recommends exporting at 150 dots per inch.", "Sam should keep text as vector shapes.", "Only the photographs need to be compressed.", "Sam plans to send a test page after revising the file."],
    rows: [
      { prompt: "What problem does Sam have?", factIndex: 0, explanation: "The printer reports that the poster file is too large." },
      { prompt: "What resolution does the technician recommend?", factIndex: 1, explanation: "The technician suggests 150 dots per inch." },
      { prompt: "What should Sam do with the text?", factIndex: 2, explanation: "The text should remain vector shapes so it stays sharp." },
      { prompt: "What will Sam do after revising the file?", factIndex: 4, explanation: "Sam plans to print a test page first." },
    ],
  },
];

const announcementGroups = [
  {
    id: "announcement-registration",
    facts: ["The workshop is next Wednesday.", "It takes place in the North Hall auditorium.", "The program starts at 1 p.m.", "Students should register online by Monday.", "A light lunch is served after the final session."],
    rows: [
      { prompt: "When will the research workshop take place?", factIndex: 0, explanation: "The announcement says the workshop is next Wednesday." },
      { prompt: "Where will the program be held?", factIndex: 1, explanation: "It will be in the North Hall auditorium." },
      { prompt: "By when should students register?", factIndex: 3, explanation: "Online registration is required by Monday because space is limited." },
    ],
  },
  {
    id: "announcement-transit",
    facts: ["The evening shuttle will use the west campus loop.", "Maintenance crews are repairing the central road.", "The temporary route serves the gym and residence hall.", "The shuttle will not stop at the library entrance.", "The route change is expected to last through Friday.", "Passengers should allow ten extra minutes."],
    rows: [
      { prompt: "Which route will the evening shuttle use?", factIndex: 0, explanation: "The shuttle switches to the west campus loop." },
      { prompt: "Why is the route changing?", factIndex: 1, explanation: "Crews are repairing the central road." },
      { prompt: "How long is the change expected to last?", factIndex: 4, explanation: "The temporary route is expected through Friday." },
    ],
  },
  {
    id: "announcement-greenhouse",
    facts: ["The greenhouse is closed Thursday morning for a safety inspection.", "Regular student access resumes at 1:30 p.m.", "Morning classes meet in Science Hall room 118.", "Students needing plant materials should contact the assistant by Wednesday."],
    rows: [
      { prompt: "Why will the greenhouse close Thursday morning?", factIndex: 0, explanation: "A scheduled safety inspection requires the closure." },
      { prompt: "When can students use the greenhouse again?", factIndex: 1, explanation: "Regular access resumes at 1:30 in the afternoon." },
      { prompt: "Where will classes meet before noon?", factIndex: 2, explanation: "They move to Science Hall room 118." },
    ],
  },
];

const academicTalkGroups = [
  {
    id: "talk-bees",
    facts: [
      "Season-long continuity of flowering plants is a useful measure for urban bee habitat.",
      "A rooftop garden may bloom in June but provide little early-spring food.",
      "Researchers compare gardens with parks and roadside plantings.",
      "Many native bees nest in bare soil or hollow stems rather than hives.",
      "Excessive landscaping can remove natural nesting sites.",
      "Bellford left small patches of undisturbed ground beside a walking path.",
      "Bee counts rose near the patches over two seasons.",
      "The results do not prove that the soil patches alone caused the increase.",
      "Habitat changes can complement the planting of flowers.",
      "Researchers recommend evaluating multiple habitat features.",
    ],
    rows: [
      { prompt: "What does the professor identify as a useful measure of bee habitat?", factIndex: 0, explanation: "The talk emphasizes flowering plants being available across the season." },
      { prompt: "What limitation can a June rooftop garden have?", factIndex: 1, explanation: "It may provide little food in early spring." },
      { prompt: "What habitats do researchers compare with gardens?", factIndex: 2, explanation: "They also study nearby parks and roadside plantings." },
      { prompt: "Where do many native bees make nests?", factIndex: 3, explanation: "Many nest in bare soil or hollow stems rather than hives." },
      { prompt: "What may excessive landscaping do?", factIndex: 4, explanation: "It can remove soil and stems that some bees use for nesting." },
      { prompt: "What did the Bellford project leave undisturbed?", factIndex: 5, explanation: "It preserved several small patches of ground beside a path." },
    ],
  },
  {
    id: "talk-mapping",
    facts: [
      "Archaeologists compare materials found at several sites when records are incomplete.",
      "Obsidian can often be matched to a geological source.",
      "Tools made from distant-source obsidian suggest movement through a network.",
      "The movement does not identify who carried the material.",
      "A material may pass through several trading partners.",
      "Researchers combine chemical analysis with artifact shape and age.",
      "Dating helps distinguish separate exchanges across centuries.",
      "Food and cloth leave fewer traces than durable stone.",
      "Surviving durable objects may seem more important than they were.",
      "Strong accounts explain several evidence types while admitting uncertainty.",
    ],
    rows: [
      { prompt: "What do archaeologists compare when written accounts are incomplete?", factIndex: 0, explanation: "They compare materials recovered at multiple sites." },
      { prompt: "Why is obsidian useful in studying trade?", factIndex: 1, explanation: "Its geological source can often be identified." },
      { prompt: "What can tools made from distant obsidian suggest?", factIndex: 2, explanation: "They indicate that the material moved through a network." },
      { prompt: "What cannot the movement of an artifact establish by itself?", factIndex: 3, explanation: "It does not reveal who carried the material." },
      { prompt: "Why is dating important when artifacts look similar?", factIndex: 6, explanation: "Dating helps show whether similar objects came from separate periods of exchange." },
      { prompt: "Why might the archaeological record overstate the role of stone?", factIndex: 7, explanation: "Perishable goods leave fewer traces than durable materials." },
    ],
  },
  {
    id: "talk-sleep",
    facts: [
      "Experiments suggest sleep can stabilize newly learned information.",
      "Some studies compare word-list retention after sleep and an equal period awake.",
      "People may retain a general pattern while forgetting exact example order.",
      "Sleep does not make memory a perfect recording.",
      "A brief review before sleep may benefit retention.",
      "Staying awake all night usually harms next-day attention.",
      "Scientists debate which sleep stages contribute to different learning tasks.",
      "Findings vary depending on the task.",
      "Steady study and sufficient sleep support learning better than an exhausting last-minute session.",
    ],
    rows: [
      { prompt: "What effect of sleep do the experiments suggest?", factIndex: 0, explanation: "Sleep may help stabilize newly learned information." },
      { prompt: "How do researchers commonly compare sleep and wakefulness?", factIndex: 1, explanation: "They test word-list retention after sleep or an equal period awake." },
      { prompt: "What may people remember better than exact example order?", factIndex: 2, explanation: "They may retain the general pattern while forgetting the order of examples." },
      { prompt: "What does the professor say about sleep and memory?", factIndex: 3, explanation: "Sleep does not preserve every memory as an exact recording." },
      { prompt: "What study practice may help before sleep?", factIndex: 4, explanation: "The talk notes that a brief review may support retention." },
      { prompt: "What is a likely effect of staying awake all night?", factIndex: 5, explanation: "An all-nighter usually harms attention the next day." },
    ],
  },
];

const listeningQuestions: PracticeQuestion[] = [
  ...choiceResponseData.map((item, index) => directQuestion(
    `toefl-listening-response-${String(index + 1).padStart(2, "0")}`,
    item.prompt,
    item.options,
    item.answer,
    item.explanation,
    item.id,
  )),
  ...conversationGroups.flatMap((group) => factQuestions(
    group.id,
    "LISTENING",
    "CONVERSATION",
    group.facts,
    group.rows,
    { audioId: group.id },
  )),
  ...announcementGroups.flatMap((group) => factQuestions(
    group.id,
    "LISTENING",
    "ANNOUNCEMENT",
    group.facts,
    group.rows,
    { audioId: group.id },
  )),
  ...academicTalkGroups.flatMap((group) => factQuestions(
    group.id,
    "LISTENING",
    "ACADEMIC_TALK",
    group.facts,
    group.rows,
    { audioId: group.id },
  )),
];

const sentenceTasks = [
  {
    prompt: "Your classmate asks where visitors can find the campus map.",
    answer: "Visitors can pick up a campus map at the information desk.",
    tiles: ["at", "the", "information", "desk.", "Visitors", "can", "pick", "up", "a", "campus", "map"],
  },
  {
    prompt: "A student asks why the seminar begins later today.",
    answer: "The guest speaker is traveling from a nearby city.",
    tiles: ["from", "a", "nearby", "city.", "The", "guest", "speaker", "is", "traveling"],
  },
  {
    prompt: "Your lab partner asks when the samples should be labeled.",
    answer: "Please label each sample before placing it in the cooler.",
    tiles: ["before", "placing", "it", "in", "the", "cooler.", "Please", "label", "each", "sample"],
  },
  {
    prompt: "A classmate asks how to reserve a study room.",
    answer: "You can reserve a study room through the library website.",
    tiles: ["through", "the", "library", "website.", "You", "can", "reserve", "a", "study", "room"],
  },
  {
    prompt: "Your instructor asks what the survey results suggest.",
    answer: "The survey results suggest that commuters value reliable buses.",
    tiles: ["that", "commuters", "The", "survey", "results", "value", "reliable", "buses.", "suggest"],
  },
  {
    prompt: "A teammate asks why the presentation needs another chart.",
    answer: "A second chart will make the comparison easier to understand.",
    tiles: ["easier", "to", "understand.", "A", "second", "chart", "will", "make", "the", "comparison"],
  },
  {
    prompt: "A student asks what happens when the building closes.",
    answer: "All visitors must leave the building by nine o'clock.",
    tiles: ["by", "nine", "o'clock.", "All", "visitors", "must", "leave", "the", "building"],
  },
  {
    prompt: "Your partner asks how the seedlings should be watered.",
    answer: "Water the seedlings gently whenever the topsoil feels dry.",
    tiles: ["whenever", "the", "topsoil", "feels", "dry.", "Water", "the", "seedlings", "gently"],
  },
  {
    prompt: "A classmate asks which source the professor recommended.",
    answer: "The professor recommended a recent article about coastal erosion.",
    tiles: ["about", "coastal", "erosion.", "a", "recent", "article", "The", "professor", "recommended"],
  },
  {
    prompt: "A visitor asks how to reach the lecture hall.",
    answer: "Follow the marked path past the fountain to the lecture hall.",
    tiles: ["to", "the", "lecture", "hall.", "Follow", "the", "marked", "path", "past", "the", "fountain"],
  },
];

const writingQuestions: PracticeQuestion[] = [
  ...sentenceTasks.map((task, index): PracticeQuestion => ({
    id: `toefl-writing-build-${String(index + 1).padStart(2, "0")}`,
    skill: "WRITING",
    questionType: "BUILD_A_SENTENCE",
    prompt: task.prompt,
    instructions: "Arrange the word and phrase tiles to form one grammatical response.",
    explanation: "The response uses the supplied phrases in a grammatical order and preserves their meaning.",
    metadata: { answerKey: task.answer, tiles: task.tiles },
  })),
  {
    id: "toefl-writing-email-01",
    skill: "WRITING",
    questionType: "WRITE_AN_EMAIL",
    prompt: "You borrowed a portable recorder from the campus media desk for a class project. The recorder stopped working during an interview, and your project deadline is Friday. Write an email to the media librarian. Explain what happened, ask whether you can exchange the recorder, and find out whether the desk can help you recover the saved audio. Use a polite, clear tone.",
    instructions: "Write an email that addresses all three requirements. Target about 7 minutes.",
    explanation: null,
    metadata: {
      emailTo: "Campus Media Librarian",
      emailSubject: "Recorder Exchange and Saved Audio",
      sampleResponse: "Subject: Recorder exchange and saved audio\n\nDear Media Librarian,\n\nI borrowed a portable recorder yesterday for a class interview, but it stopped working before I finished. My project is due Friday. Could I exchange it for another recorder today? I would also appreciate advice about recovering the audio already saved on the device. Please let me know when I can bring it to the media desk.\n\nThank you,\nA student",
      answerGuidance: "A strong email clearly explains the problem, requests an exchange, asks about the saved recording, and uses an appropriate greeting and closing.",
      evaluationCriteria: ["task completion", "clarity and organization", "appropriate tone", "grammar and vocabulary"],
    },
  },
  {
    id: "toefl-writing-discussion-01",
    skill: "WRITING",
    questionType: "ACADEMIC_DISCUSSION",
    prompt: "Professor: Our university is considering extending library hours during the final month of each term. Do you think the library should stay open later, or should the university invest those resources in more online study support? Explain your view.\n\nMaya: Later hours would help students who need a quiet place after work.\n\nJordan: Online tutoring and digital resources would help more students, including commuters who cannot stay on campus.",
    instructions: "Write a contribution to the academic discussion. State and support your own position, responding to the ideas above. Target about 10 minutes.",
    explanation: null,
    metadata: {
      sampleResponse: "I would prioritize extending library hours during the final month, while keeping essential online resources available. Students who work or share crowded housing may not have a quiet place to study after regular closing time. A later schedule would also let commuters remain on campus between evening classes. Online tutoring is valuable, but it cannot fully replace a quiet study environment. The university could test later hours in one library and compare attendance and student feedback before making the change permanent.",
      answerGuidance: "A strong response states a clear position, develops it with relevant reasoning or an example, and engages with at least one idea in the discussion.",
      evaluationCriteria: ["relevance and development", "organization and coherence", "language use", "engagement with the discussion"],
    },
  },
];

const repeatSentences = [
  { audioId: "repeat-01", seconds: 8, answer: "The library is beside the student center." },
  { audioId: "repeat-02", seconds: 9, answer: "The bus stop is across from the science building." },
  { audioId: "repeat-03", seconds: 10, answer: "Walk past the fountain to reach the library entrance." },
  { audioId: "repeat-04", seconds: 10, answer: "The student center café closes earlier on Friday afternoons." },
  { audioId: "repeat-05", seconds: 11, answer: "A visitor badge is required to enter the research laboratories." },
  { audioId: "repeat-06", seconds: 12, answer: "The campus bookstore is behind the lecture hall, along the marked path." },
  { audioId: "repeat-07", seconds: 12, answer: "Students who need accessible routes should use the level walkway connecting the bus stop, library, and student center." },
];

const repeatQuestions: PracticeQuestion[] = repeatSentences.map((item, index) => ({
  id: `toefl-speaking-repeat-${String(index + 1).padStart(2, "0")}`,
  skill: "SPEAKING",
  questionType: "LISTEN_AND_REPEAT",
  prompt: `Listen to sentence ${index + 1} and repeat it aloud.`,
  instructions: `Look at the campus map, then repeat the recording. You have ${item.seconds} seconds to respond.`,
  explanation: null,
  audioId: item.audioId,
  metadata: {
    responseTimeSec: item.seconds,
    visualAssetUrl: "/images/campus-practice-map.svg",
    visualAlt: "Campus map with the library, student center, science building, lecture hall, bookstore, fountain, and bus stop.",
    answerGuidance: `Expected sentence: ${item.answer}`,
    evaluationCriteria: ["word accuracy", "pronunciation", "fluency"],
  },
}));

const interviewPrompts = [
  {
    prompt: "What is one skill you would like to develop this year, and how would you practice it?",
    sample: "I would like to become more confident speaking in public. I plan to practice by asking questions in class and joining a student discussion group. I can also record short presentations and listen for places where I speak too quickly. Regular practice would help me improve gradually.",
  },
  {
    prompt: "Describe a place on campus or in your community where you like to study. What makes it effective for you?",
    sample: "I like studying in the quiet area on the library's second floor. It has natural light, comfortable desks, and few distractions. I can find reference books nearby, but the space is quiet enough for focused reading. When I need a break, the courtyard is only a short walk away.",
  },
  {
    prompt: "Tell me about a time you had to adjust a plan because something unexpected happened. What did you do?",
    sample: "During a group project, our interview participant had to cancel at the last minute. We divided the remaining work and contacted another participant who could meet online. I updated our schedule and shared the new responsibilities with the group. We finished on time because everyone understood the revised plan.",
  },
  {
    prompt: "Some students prefer to complete projects individually, while others prefer working in groups. Which do you prefer, and why?",
    sample: "I prefer group projects when the task benefits from different perspectives. Team members can divide research and check one another's reasoning. I also learn how other people approach a problem. For a short task that requires one consistent style, however, working alone can be more efficient.",
  },
];

const interviewQuestions: PracticeQuestion[] = interviewPrompts.map((item, index) => ({
  id: `toefl-speaking-interview-${String(index + 1).padStart(2, "0")}`,
  skill: "SPEAKING",
  questionType: "TAKE_AN_INTERVIEW",
  prompt: item.prompt,
  instructions: "Respond naturally without preparation. You have up to 45 seconds.",
  explanation: null,
  metadata: {
    responseTimeSec: 45,
    sampleResponse: item.sample,
    answerGuidance: "Evaluate whether the response answers the question directly, supports ideas with relevant details, and is understandable and coherent.",
    evaluationCriteria: ["relevance and development", "coherence", "pronunciation and fluency", "grammar and vocabulary"],
  },
}));

export const practiceQuestions: PracticeQuestion[] = [
  ...completeWordQuestions,
  ...dailyQuestions,
  ...wetlandQuestions,
  ...corridorQuestions,
  ...listeningQuestions,
  ...writingQuestions,
  ...repeatQuestions,
  ...interviewQuestions,
];

export const expectedQuestionCounts = TOEFL_PRACTICE_QUESTION_COUNTS;

export function getPracticeContentValidationErrors() {
  const errors: string[] = [];
  const questionIds = new Set<string>();
  const prompts = new Set<string>();
  const passageIds = new Set(readingPassages.map((passage) => passage.id));
  const audioIds = new Set(audioItems.map((item) => item.id));
  const counts: Record<PracticeSkill, number> = { READING: 0, LISTENING: 0, WRITING: 0, SPEAKING: 0 };

  if (audioIds.size !== audioItems.length) errors.push("Audio item IDs must be unique.");
  for (const question of practiceQuestions) {
    if (questionIds.has(question.id)) errors.push(`Duplicate question ID: ${question.id}`);
    questionIds.add(question.id);
    const normalizedPrompt = question.prompt.trim().toLowerCase();
    if (prompts.has(normalizedPrompt)) errors.push(`Duplicate question prompt: ${question.prompt}`);
    prompts.add(normalizedPrompt);
    counts[question.skill]++;
    if (question.passageId && !passageIds.has(question.passageId)) errors.push(`Missing passage for ${question.id}.`);
    if (question.audioId && !audioIds.has(question.audioId)) errors.push(`Missing audio for ${question.id}.`);
    if (question.options) {
      if (question.options.length !== 4 || new Set(question.options).size !== question.options.length) {
        errors.push(`${question.id} must have four distinct answer choices.`);
      }
      if (
        question.correctOptionIndex === undefined ||
        question.correctOptionIndex < 0 ||
        question.correctOptionIndex >= question.options.length
      ) {
        errors.push(`${question.id} has no valid answer key.`);
      }
    } else if (
      (question.questionType === "COMPLETE_THE_WORDS" || question.questionType === "BUILD_A_SENTENCE") &&
      typeof question.metadata.answerKey !== "string"
    ) {
      errors.push(`${question.id} has no text answer key.`);
    }
    if (
      (question.questionType === "WRITE_AN_EMAIL" ||
        question.questionType === "ACADEMIC_DISCUSSION" ||
        question.questionType === "LISTEN_AND_REPEAT" ||
        question.questionType === "TAKE_AN_INTERVIEW") &&
      (typeof question.metadata.sampleResponse !== "string" && typeof question.metadata.answerGuidance !== "string")
    ) {
      errors.push(`${question.id} is missing instructor guidance.`);
    }
  }
  for (const [skill, expected] of Object.entries(expectedQuestionCounts)) {
    if (counts[skill as PracticeSkill] !== expected) {
      errors.push(`${skill} has ${counts[skill as PracticeSkill]} questions; expected ${expected}.`);
    }
  }
  return errors;
}

