import type { PracticeQuestionType, PracticeSkill } from "../exams/toefl-practice-content";
import { additionalSpeakingQuestions } from "./speaking-practice-content";

type PracticePoolQuestion = {
  id: string;
  skill: PracticeSkill;
  questionType: PracticeQuestionType;
  prompt: string;
  instructions?: string;
  explanation?: string | null;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  readingPassageId?: string;
  listeningScriptId?: string;
  options?: string[];
  correctOptionIndex?: number;
  metadata?: Record<string, unknown>;
};

export const practicePoolPassages = [
  {
    id: "practice-reading-materials-exchange",
    title: "Campus Materials Exchange",
    content: `NOTICE: End-of-Term Materials Exchange

Students may donate textbooks, lab coats, calculators, and unopened art supplies from Monday through Thursday in Room 118 of the Student Center. Items must be clean and in usable condition. Please attach a note with the course name if an item is intended for a particular class.

The exchange opens to all students on Friday from 10:00 a.m. to 3:00 p.m. No payment is required, but students may take no more than three items. Any materials remaining after Friday will be delivered to the community learning center.

To arrange an accessible pickup time, email the Student Activities Office by Wednesday afternoon.`,
  },
  {
    id: "practice-reading-urban-trees",
    title: "How Urban Trees Cool Streets",
    content: `Trees can make city streets cooler, but their influence is more complex than simply providing shade. A tree canopy blocks a portion of incoming sunlight from reaching pavement and building walls. Because shaded surfaces absorb less solar energy during the day, they release less heat after sunset.

Trees also release water vapor through their leaves. This process, called transpiration, uses some of the heat in the surrounding air. The effect is strongest when trees have enough water and when several planted areas are connected. A single small tree may cool one sidewalk, while a connected line of mature trees can improve conditions along an entire walking route.

City planners must still select species carefully. Roots need room to grow, and branches must not obstruct signs or power lines. In dry neighborhoods, young trees also require regular watering until their roots are established. For these reasons, successful planting programs combine suitable species with long-term maintenance rather than focusing only on the number of trees planted.`,
  },
  {
    id: "practice-reading-wetland-restoration",
    title: "Wetland Restoration",
    content: `A restored [1]wetl___ can provide a home for birds, insects, and fish. Native plants help keep soil in place and slow the movement of water. Their roots also take up some [2]nutri____ that would otherwise reach nearby streams. When water moves through the wetland slowly, plants and soil can [3]abso__ some pollutants. These benefits make healthy wetlands an important part of a community's climate [4]resili____ plan.`,
  },
] as const;

export const practicePoolScripts = [
  {
    id: "practice-listening-response-library-hours",
    title: "Library Hours",
    transcript: "A student asks whether the library will stay open late during the week.",
    durationSec: 8,
  },
  {
    id: "practice-listening-response-field-trip",
    title: "Field Trip",
    transcript: "A student says the field trip bus leaves before her afternoon class ends.",
    durationSec: 8,
  },
  {
    id: "practice-listening-response-printer",
    title: "Shared Printer",
    transcript: "A classmate says the shared printer is out of paper again.",
    durationSec: 7,
  },
  {
    id: "practice-listening-conversation-garden",
    title: "Campus Garden Project",
    transcript: `Leah: Are you still looking for volunteers for the campus garden?
Noah: Yes. We meet on Saturday morning, but the greenhouse is closed this week.
Leah: Where will the seedlings go?
Noah: The facilities team offered us the courtyard beside the art building.
Leah: Should I bring anything?
Noah: Please bring gloves. We already have tools and compost.`,
    durationSec: 32,
  },
  {
    id: "practice-listening-conversation-photography",
    title: "Photography Workshop",
    transcript: `Mina: I registered for the photography workshop, but I have a question about the equipment.
Owen: You can borrow a camera from the media desk if you reserve one by Thursday.
Mina: Do I need to bring a memory card?
Owen: No. The workshop provides one, and you can keep your photos on the student drive.
Mina: Great. I will reserve a camera after class.`,
    durationSec: 30,
  },
  {
    id: "practice-listening-announcement-bike-repair",
    title: "Bike Repair Clinic",
    transcript: `The campus transportation office will host a free bicycle repair clinic next Tuesday outside the recreation center. Students can learn how to check tire pressure, adjust brakes, and clean a chain. No appointment is needed, but participants should bring their own bicycles. The clinic runs from noon until four o'clock. If it rains, the event will move to the covered loading area behind the building.`,
    durationSec: 32,
  },
  {
    id: "practice-listening-talk-seed-banks",
    title: "Seed Banks and Crop Diversity",
    transcript: `A seed bank stores seeds from many plant varieties so they can be protected and studied. This matters because farms often rely on a small number of crops selected for high yields. If a disease affects one widely planted variety, farmers may have few alternatives. Seeds preserved from older or locally adapted plants can provide useful traits for developing more resistant crops. Seed banks do not replace farms or living habitats. Instead, they preserve genetic material that researchers and growers may need in the future. Maintaining accurate records is essential because a seed is useful only when its origin and growing conditions are known.`,
    durationSec: 40,
  },
  {
    id: "practice-listening-talk-museum-labels",
    title: "Museum Labels",
    transcript: `Museum labels are short, but designing them requires careful choices. A label must identify an object and provide enough context for visitors to understand why it matters. Long technical explanations can discourage people from reading, while vague descriptions leave them without useful information. Some museums now test labels with visitors before opening an exhibition. Staff observe where people pause and ask which terms are unclear. These tests do not mean every visitor needs the same explanation. Rather, they help writers remove unnecessary jargon and make the main idea easier to find.`,
    durationSec: 42,
  },
  {
    id: "practice-speaking-repeat-01",
    title: "Speaking Repeat Prompt 1",
    transcript: "The science museum offers free admission on the first Sunday of each month.",
    durationSec: 8,
  },
  {
    id: "practice-speaking-repeat-02",
    title: "Speaking Repeat Prompt 2",
    transcript: "Please return the borrowed microphone to the language laboratory before noon.",
    durationSec: 8,
  },
  {
    id: "practice-speaking-repeat-03",
    title: "Speaking Repeat Prompt 3",
    transcript: "The history department moved its guest lecture to a larger room.",
    durationSec: 8,
  },
  {
    id: "practice-speaking-repeat-04",
    title: "Speaking Repeat Prompt 4",
    transcript: "Students can collect their printed maps from the front desk.",
    durationSec: 7,
  },
  {
    id: "practice-speaking-repeat-05",
    title: "Speaking Repeat Prompt 5",
    transcript: "The evening shuttle stops outside the residence hall every twenty minutes.",
    durationSec: 8,
  },
  {
    id: "practice-speaking-repeat-06",
    title: "Speaking Repeat Prompt 6",
    transcript: "Visitors should sign in at reception before entering the research center.",
    durationSec: 8,
  },
] as const;

const buildSentenceQuestions: PracticePoolQuestion[] = [
  {
    id: "practice-writing-sentence-01",
    skill: "WRITING",
    questionType: "BUILD_A_SENTENCE",
    prompt: "Your classmate asks where the photography workshop meets.",
    instructions: "Arrange the tiles to form one grammatical response.",
    explanation: "The sentence answers the question with the supplied location.",
    difficulty: "EASY",
    metadata: {
      answerKey: "The photography workshop meets in the media studio.",
      tiles: ["in", "the", "media", "studio.", "The", "photography", "workshop", "meets"],
    },
  },
  {
    id: "practice-writing-sentence-02",
    skill: "WRITING",
    questionType: "BUILD_A_SENTENCE",
    prompt: "A student asks when the garden volunteers should arrive.",
    instructions: "Arrange the tiles to form one grammatical response.",
    explanation: "The response gives the requested arrival time.",
    difficulty: "EASY",
    metadata: {
      answerKey: "Please arrive at the garden by nine on Saturday.",
      tiles: ["by", "nine", "on", "Saturday.", "Please", "arrive", "at", "the", "garden"],
    },
  },
  {
    id: "practice-writing-sentence-03",
    skill: "WRITING",
    questionType: "BUILD_A_SENTENCE",
    prompt: "Your partner asks why the survey needs more responses.",
    instructions: "Arrange the tiles to form one grammatical response.",
    explanation: "The response explains how additional answers improve the survey.",
    difficulty: "MEDIUM",
    metadata: {
      answerKey: "More responses will make the survey results more reliable.",
      tiles: ["the", "survey", "More", "reliable.", "responses", "will", "make", "results", "more"],
    },
  },
  {
    id: "practice-writing-sentence-04",
    skill: "WRITING",
    questionType: "BUILD_A_SENTENCE",
    prompt: "A visitor asks how to borrow a camera.",
    instructions: "Arrange the tiles to form one grammatical response.",
    explanation: "The response describes the reservation step.",
    difficulty: "MEDIUM",
    metadata: {
      answerKey: "Reserve a camera at the media desk before Thursday.",
      tiles: ["before", "Thursday.", "Reserve", "a", "camera", "at", "the", "media", "desk"],
    },
  },
];

const emailQuestions: PracticePoolQuestion[] = [
  {
    id: "practice-writing-email-01",
    skill: "WRITING",
    questionType: "WRITE_AN_EMAIL",
    prompt: "You registered for a campus photography workshop, but you will arrive ten minutes late because of a required class. Write to the organizer. Explain the conflict, ask whether late arrival is acceptable, and ask what equipment you should bring.",
    instructions: "Write a polite, concise email that addresses each request.",
    difficulty: "EASY",
    metadata: {
      emailTo: "Campus Photography Workshop Organizer",
      emailSubject: "Arriving Late to the Photography Workshop",
      sampleResponse: "Subject: Photography workshop\n\nDear Workshop Organizer,\n\nI registered for the photography workshop, but my required class ends ten minutes after the workshop begins. Would it be all right if I arrived late? Please also let me know whether I should bring a camera or any other equipment.\n\nThank you for your help.\n\nBest,\nA student",
      answerGuidance: "A complete email explains the timing conflict, asks permission to arrive late, and checks what equipment is needed.",
    },
  },
  {
    id: "practice-writing-email-02",
    skill: "WRITING",
    questionType: "WRITE_AN_EMAIL",
    prompt: "You borrowed a book from the department reading room and noticed that one page is loose. Write to the room coordinator. Describe the condition, ask how to return the book, and offer to provide any details about when you borrowed it.",
    instructions: "Use a respectful tone and include the information the coordinator needs.",
    difficulty: "MEDIUM",
    metadata: {
      emailTo: "Department Reading Room Coordinator",
      emailSubject: "Loose Page in a Borrowed Book",
      sampleResponse: "Subject: Reading room book\n\nDear Reading Room Coordinator,\n\nI borrowed a book from the department reading room yesterday and noticed that one page is loose. I wanted to let you know so the book can be repaired. Should I return it directly to the reading room desk? I can also provide the title and the time I checked it out if that would be helpful.\n\nThank you,\nA student",
      answerGuidance: "Clearly report the damage, ask where to return the book, and offer useful checkout details.",
    },
  },
  {
    id: "practice-writing-email-03",
    skill: "WRITING",
    questionType: "WRITE_AN_EMAIL",
    prompt: "You signed up to volunteer at a community garden but have not received the meeting location. Write to the volunteer coordinator. Confirm your registration, request the location, and ask whether you should bring any supplies.",
    instructions: "Write a clear email with a greeting and closing.",
    difficulty: "EASY",
    metadata: {
      emailTo: "Community Garden Volunteer Coordinator",
      emailSubject: "Volunteer Meeting Location and Supplies",
      sampleResponse: "Subject: Garden volunteer details\n\nDear Volunteer Coordinator,\n\nI signed up to help at the community garden this Saturday. Could you please confirm that my registration was received and tell me where volunteers should meet? I would also like to know whether I should bring gloves or other supplies.\n\nThanks for your help.\n\nBest,\nA student",
      answerGuidance: "Confirm registration, ask for the meeting place, and check whether supplies are needed.",
    },
  },
  {
    id: "practice-writing-email-04",
    skill: "WRITING",
    questionType: "WRITE_AN_EMAIL",
    prompt: "A campus lecture you planned to attend has changed rooms, and the new room is not listed on the event page. Write to the event office. Identify the lecture, explain what information is missing, and ask for the updated location.",
    instructions: "Keep the message focused and courteous.",
    difficulty: "MEDIUM",
    metadata: {
      emailTo: "Campus Event Office",
      emailSubject: "Updated Lecture Location",
      sampleResponse: "Subject: Updated lecture location\n\nDear Event Office,\n\nI plan to attend the lecture on local water conservation this Thursday. The event page says the room has changed, but it does not list the new location. Could you please tell me where the lecture will take place?\n\nThank you for updating me.\n\nSincerely,\nA student",
      answerGuidance: "Identify the event, explain which detail is missing, and request the new room.",
    },
  },
];

const discussionQuestions: PracticePoolQuestion[] = [
  {
    id: "practice-writing-discussion-01",
    skill: "WRITING",
    questionType: "ACADEMIC_DISCUSSION",
    prompt: "Professor: Our university is considering creating a quiet study area in every academic building. Do you think this would be more useful than expanding the central library? Explain your view.\n\nNadia: Small study areas would help students between classes.\n\nEvan: One larger library could provide more books and staff support.",
    instructions: "Contribute your own position and support it with reasons or an example.",
    difficulty: "MEDIUM",
    metadata: {
      sampleResponse: "I would create small quiet study areas in academic buildings. Students often have only a short break between classes, so a nearby space would let them review notes without walking across campus. The central library is important for longer study sessions, but it cannot be equally convenient for everyone. The university could begin by converting unused rooms in the busiest buildings and then measure how often students use them.",
      answerGuidance: "State a clear position, develop it with relevant reasoning, and connect it to at least one idea in the discussion.",
    },
  },
  {
    id: "practice-writing-discussion-02",
    skill: "WRITING",
    questionType: "ACADEMIC_DISCUSSION",
    prompt: "Professor: Some courses require students to complete a short project with a local organization. Should this be part of every major, or should projects remain optional?\n\nRina: Required projects would help students apply course ideas.\n\nMarcus: Optional projects would let students focus on their specific interests.",
    instructions: "Write a focused contribution that responds to the discussion.",
    difficulty: "MEDIUM",
    metadata: {
      sampleResponse: "I would make one community project part of each major, while allowing students to choose the organization or topic. Applying course concepts can reveal practical challenges that are not obvious in a textbook. For example, a statistics student could help a nonprofit organize survey results. Giving students choices would also address Marcus's concern that projects may not fit everyone's interests.",
      answerGuidance: "Take a position and explain how your reasoning relates to the two students' comments.",
    },
  },
  {
    id: "practice-writing-discussion-03",
    skill: "WRITING",
    questionType: "ACADEMIC_DISCUSSION",
    prompt: "Professor: The student center has limited space. Should it add more group meeting rooms or expand its individual study area?\n\nElena: Group rooms are often fully booked during project deadlines.\n\nDarius: Many students need a quiet place between classes.",
    instructions: "State and support your own choice.",
    difficulty: "EASY",
    metadata: {
      sampleResponse: "I would add more group meeting rooms because students can usually find individual study space in other campus buildings, but group work requires people to speak together. When rooms are unavailable, project teams may meet in busy hallways and disturb others. The center could reserve a few rooms for short sessions so more groups have a chance to use them.",
      answerGuidance: "Make the choice clear and support it with a specific reason or example.",
    },
  },
  {
    id: "practice-writing-discussion-04",
    skill: "WRITING",
    questionType: "ACADEMIC_DISCUSSION",
    prompt: "Professor: Should the university replace some printed course readings with digital versions?\n\nTomas: Digital readings are easier to search and carry.\n\nAisha: Printed pages help me concentrate and take notes.",
    instructions: "Contribute a balanced, supported opinion to the discussion.",
    difficulty: "HARD",
    metadata: {
      sampleResponse: "I would offer digital readings as the default but keep printed copies available when students request them. Digital files are convenient and allow students to search for key terms, which is especially useful in long readings. However, Aisha is right that some people concentrate better on paper. A flexible system would reduce printing while still supporting different study habits.",
      answerGuidance: "Present a clear position, develop it with concrete reasoning, and engage with the ideas in the prompt.",
    },
  },
];

const readingQuestions: PracticePoolQuestion[] = [
  {
    id: "practice-reading-notice-01",
    skill: "READING",
    questionType: "READ_IN_DAILY_LIFE",
    prompt: "When can students collect items from the materials exchange?",
    explanation: "The notice says the exchange is open Friday from 10:00 a.m. to 3:00 p.m.",
    difficulty: "EASY",
    readingPassageId: "practice-reading-materials-exchange",
    options: [
      "Thursday from 10:00 a.m. to 3:00 p.m.",
      "Friday from 8:00 a.m. until noon.",
      "Friday from 10:00 a.m. to 3:00 p.m.",
      "Monday from 10:00 a.m. to 3:00 p.m.",
    ],
    correctOptionIndex: 2,
  },
  {
    id: "practice-reading-notice-02",
    skill: "READING",
    questionType: "READ_IN_DAILY_LIFE",
    prompt: "What should a student do if an item is intended for a particular course?",
    explanation: "Donors are asked to attach a note with the course name.",
    difficulty: "EASY",
    readingPassageId: "practice-reading-materials-exchange",
    options: [
      "Attach a note with the course name",
      "Email the office with the course name",
      "Ask the instructor to label the item",
      "Bring the item to the center on Friday",
    ],
    correctOptionIndex: 0,
  },
  {
    id: "practice-reading-notice-03",
    skill: "READING",
    questionType: "READ_IN_DAILY_LIFE",
    prompt: "How many items may each student take?",
    explanation: "The notice limits each student to three items.",
    difficulty: "EASY",
    readingPassageId: "practice-reading-materials-exchange",
    options: [
      "Choose one item from every course",
      "Take up to three items each day",
      "Reserve no more than two items",
      "Take no more than three items",
    ],
    correctOptionIndex: 3,
  },
  {
    id: "practice-reading-notice-04",
    skill: "READING",
    questionType: "READ_IN_DAILY_LIFE",
    prompt: "What should a student do to arrange an accessible pickup time?",
    explanation: "Students should email the Student Activities Office by Wednesday afternoon.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-materials-exchange",
    options: [
      "Visit the office before the exchange opens",
      "Email the office by Wednesday afternoon",
      "Ask the community center for a pickup time",
      "Call the student center after Friday",
    ],
    correctOptionIndex: 1,
  },
  {
    id: "practice-reading-academic-01",
    skill: "READING",
    questionType: "READ_ACADEMIC_PASSAGE",
    prompt: "According to the passage, why do shaded surfaces release less heat after sunset?",
    explanation: "They absorb less solar energy during the day.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-urban-trees",
    options: [
      "They stay damp because nearby trees receive more water.",
      "They cool quickly when wind passes between buildings.",
      "They lose heat because branches block the evening air.",
      "They absorb less solar energy during the day.",
    ],
    correctOptionIndex: 3,
  },
  {
    id: "practice-reading-academic-02",
    skill: "READING",
    questionType: "READ_ACADEMIC_PASSAGE",
    prompt: "What does the passage say about transpiration?",
    explanation: "Water vapor released through leaves uses some heat in the surrounding air.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-urban-trees",
    options: [
      "It releases vapor that draws some heat from nearby air.",
      "It moves water into roots and keeps the soil shaded.",
      "It stops sunlight from reaching every nearby surface.",
      "It happens only when several tree canopies touch.",
    ],
    correctOptionIndex: 0,
  },
  {
    id: "practice-reading-academic-03",
    skill: "READING",
    questionType: "READ_ACADEMIC_PASSAGE",
    prompt: "Why can a connected line of mature trees be more effective than one small tree?",
    explanation: "The passage contrasts the shade of one sidewalk with improvements along an entire route.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-urban-trees",
    options: [
      "It lets one small tree cool a whole neighborhood.",
      "It keeps roots farther from sidewalks and buildings.",
      "It can improve conditions along an entire walking route.",
      "It removes the need to select suitable tree species.",
    ],
    correctOptionIndex: 2,
  },
  {
    id: "practice-reading-academic-04",
    skill: "READING",
    questionType: "READ_ACADEMIC_PASSAGE",
    prompt: "What is the main point of the final paragraph?",
    explanation: "Successful urban planting depends on suitable species and continued maintenance.",
    difficulty: "HARD",
    readingPassageId: "practice-reading-urban-trees",
    options: [
      "Planting programs need careful species choices and maintenance.",
      "Cities should prioritize tree numbers over long-term care.",
      "Power lines are the main cause of urban heat.",
      "Dry weather makes young trees unsuitable for city streets.",
    ],
    correctOptionIndex: 0,
  },
  {
    id: "practice-reading-words-01",
    skill: "READING",
    questionType: "COMPLETE_THE_WORDS",
    prompt: "Complete blank 1 in the passage.",
    explanation: "A wetland is the ecosystem described in the passage.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-wetland-restoration",
    metadata: { answerKey: "wetland" },
  },
  {
    id: "practice-reading-words-02",
    skill: "READING",
    questionType: "COMPLETE_THE_WORDS",
    prompt: "Complete blank 2 in the passage.",
    explanation: "Wetland plants take up nutrients from the water.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-wetland-restoration",
    metadata: { answerKey: "nutrients" },
  },
  {
    id: "practice-reading-words-03",
    skill: "READING",
    questionType: "COMPLETE_THE_WORDS",
    prompt: "Complete blank 3 in the passage.",
    explanation: "Plants and soil can absorb some pollutants.",
    difficulty: "MEDIUM",
    readingPassageId: "practice-reading-wetland-restoration",
    metadata: { answerKey: "absorb" },
  },
  {
    id: "practice-reading-words-04",
    skill: "READING",
    questionType: "COMPLETE_THE_WORDS",
    prompt: "Complete blank 4 in the passage.",
    explanation: "Wetlands support a community's resilience to climate effects.",
    difficulty: "HARD",
    readingPassageId: "practice-reading-wetland-restoration",
    metadata: { answerKey: "resilience" },
  },
];

const listeningQuestions: PracticePoolQuestion[] = [
  {
    id: "practice-listening-response-01",
    skill: "LISTENING",
    questionType: "CHOOSE_A_RESPONSE",
    prompt: "What is the most helpful response?",
    explanation: "It answers the student's question by offering a likely schedule change.",
    difficulty: "EASY",
    listeningScriptId: "practice-listening-response-library-hours",
    options: [
      "I can show you where the library keeps its new books.",
      "Yes, it often extends its hours near exam week.",
      "The study room is available for group projects today.",
      "I usually arrive on campus before my first class.",
    ],
    correctOptionIndex: 1,
  },
  {
    id: "practice-listening-response-02",
    skill: "LISTENING",
    questionType: "CHOOSE_A_RESPONSE",
    prompt: "What is the most helpful response?",
    explanation: "It addresses the conflict by suggesting a practical way to join the trip.",
    difficulty: "EASY",
    listeningScriptId: "practice-listening-response-field-trip",
    options: [
      "The bus leaves at the north entrance after lunch.",
      "You can register for the trip at the student center.",
      "The field trip is part of next week's class.",
      "Ask your instructor whether you can meet us there.",
    ],
    correctOptionIndex: 3,
  },
  {
    id: "practice-listening-response-03",
    skill: "LISTENING",
    questionType: "CHOOSE_A_RESPONSE",
    prompt: "What is the most helpful response?",
    explanation: "It responds to the printer problem with a useful next step.",
    difficulty: "EASY",
    listeningScriptId: "practice-listening-response-printer",
    options: [
      "I can direct you to another printer near the computer lab.",
      "The paper order should arrive before the weekend.",
      "Our class copies are stored in the shared office.",
      "I printed my assignment on the other side of campus.",
    ],
    correctOptionIndex: 0,
  },
  {
    id: "practice-listening-conversation-01",
    skill: "LISTENING",
    questionType: "CONVERSATION",
    prompt: "Where will the garden volunteers work this week?",
    explanation: "Noah says they will use the courtyard beside the art building.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-conversation-garden",
    options: [
      "On the lawn beside the student center",
      "Inside the greenhouse near the library",
      "In the courtyard beside the art building",
      "At the garden behind the recreation center",
    ],
    correctOptionIndex: 2,
  },
  {
    id: "practice-listening-conversation-02",
    skill: "LISTENING",
    questionType: "CONVERSATION",
    prompt: "What does Noah ask Leah to bring?",
    explanation: "Noah asks her to bring gloves; tools and compost are already available.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-conversation-garden",
    options: ["Gloves", "Seeds", "Watering cans", "Plant labels"],
    correctOptionIndex: 0,
  },
  {
    id: "practice-listening-conversation-03",
    skill: "LISTENING",
    questionType: "CONVERSATION",
    prompt: "What must Mina do to borrow a camera?",
    explanation: "Owen says she should reserve one from the media desk by Thursday.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-conversation-photography",
    options: [
      "Visit the media desk before class.",
      "Bring a personal camera to the workshop.",
      "Upload a photograph to the student drive.",
      "Reserve one by Thursday.",
    ],
    correctOptionIndex: 3,
  },
  {
    id: "practice-listening-conversation-04",
    skill: "LISTENING",
    questionType: "CONVERSATION",
    prompt: "Where will Mina's photos be stored?",
    explanation: "Owen says she can keep them on the student drive.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-conversation-photography",
    options: [
      "On Mina's memory card",
      "On the student drive",
      "At the media desk",
      "In the workshop room",
    ],
    correctOptionIndex: 1,
  },
  {
    id: "practice-listening-announcement-01",
    skill: "LISTENING",
    questionType: "ANNOUNCEMENT",
    prompt: "What should participants bring to the repair clinic?",
    explanation: "The announcement says participants should bring their own bicycles.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-announcement-bike-repair",
    options: [
      "A repair appointment",
      "A bicycle lock and helmet",
      "Their own bicycles",
      "A student ID and campus map",
    ],
    correctOptionIndex: 2,
  },
  {
    id: "practice-listening-announcement-02",
    skill: "LISTENING",
    questionType: "ANNOUNCEMENT",
    prompt: "Where will the clinic move if it rains?",
    explanation: "The event will move to the covered loading area behind the building.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-announcement-bike-repair",
    options: [
      "To the covered loading area behind the building",
      "Inside the recreation center near the entrance",
      "To the courtyard beside the art building",
      "Into the transportation office across campus",
    ],
    correctOptionIndex: 0,
  },
  {
    id: "practice-listening-talk-01",
    skill: "LISTENING",
    questionType: "ACADEMIC_TALK",
    prompt: "Why can preserving seeds from many varieties be useful to farmers?",
    explanation: "Preserved varieties may have traits that help researchers develop disease-resistant crops.",
    difficulty: "HARD",
    listeningScriptId: "practice-listening-talk-seed-banks",
    options: [
      "They can replace field research on current crops.",
      "They let farmers avoid recording seed origins.",
      "They ensure that every crop produces the same harvest.",
      "They may preserve traits useful for resistant crops.",
    ],
    correctOptionIndex: 3,
  },
  {
    id: "practice-listening-talk-02",
    skill: "LISTENING",
    questionType: "ACADEMIC_TALK",
    prompt: "According to the talk, what makes a seed useful for future research?",
    explanation: "The seed's origin and growing conditions need to be recorded accurately.",
    difficulty: "HARD",
    listeningScriptId: "practice-listening-talk-seed-banks",
    options: [
      "The size of its container and the age of the seed.",
      "The seed's origin and the conditions where it grew.",
      "The number of farms that have already planted it.",
      "The name of the researcher who stored it.",
    ],
    correctOptionIndex: 1,
  },
  {
    id: "practice-listening-talk-03",
    skill: "LISTENING",
    questionType: "ACADEMIC_TALK",
    prompt: "Why do some museums test labels with visitors?",
    explanation: "Testing helps identify confusing terms and remove unnecessary jargon.",
    difficulty: "MEDIUM",
    listeningScriptId: "practice-listening-talk-museum-labels",
    options: [
      "To decide which objects should be returned to donors.",
      "To learn which exhibits need longer technical explanations.",
      "To identify confusing terms and remove unnecessary jargon.",
      "To determine how many objects visitors see in one trip.",
    ],
    correctOptionIndex: 2,
  },
];

const extraSpeakingQuestions = [
  {
    id: "practice-speaking-interview-15",
    prompt: "Describe a small change that made your daily routine easier.",
    instructions: "Explain what changed and why it helped.",
    responseTimeSec: 45,
    sampleResponse: "I started preparing my bag the night before class. I check the next day's schedule, put the right books inside, and charge my laptop. This takes only a few minutes, but it prevents me from forgetting materials when I am in a hurry. I also feel more relaxed in the morning because I can leave on time.",
    answerGuidance: "Identify the change and explain its effect with a concrete detail.",
  },
  {
    id: "practice-speaking-interview-16",
    prompt: "Would you rather take a course with frequent short assignments or a few major projects?",
    instructions: "Choose one approach and give supporting reasons.",
    responseTimeSec: 45,
    sampleResponse: "I prefer frequent short assignments because they help me notice misunderstandings before they become serious. A brief weekly task gives me a reason to review the material regularly instead of studying everything at the end. Major projects can be useful too, but smaller deadlines make it easier for me to plan my workload.",
    answerGuidance: "State your preference and connect it to how you learn or organize your work.",
  },
  {
    id: "practice-speaking-interview-17",
    prompt: "Talk about a public place you use often and explain why it is useful.",
    instructions: "Describe the place and give specific examples.",
    responseTimeSec: 45,
    sampleResponse: "I use the neighborhood library several times a month. It has quiet tables where I can focus, and the staff can help me find reliable information for class projects. I also borrow novels there, which gives me something enjoyable to read on the bus. The library is useful because it supports both my studies and my free time.",
    answerGuidance: "Name the place and explain its value using specific activities or features.",
  },
  {
    id: "practice-speaking-interview-18",
    prompt: "Describe a time you had to adjust a plan unexpectedly.",
    instructions: "Explain what changed and how you responded.",
    responseTimeSec: 45,
    sampleResponse: "My group planned to interview a guest speaker outdoors, but heavy rain began shortly before the appointment. I contacted the guest and asked whether we could use an empty classroom nearby. The group moved the equipment indoors and continued on schedule. The experience taught me to prepare a backup location whenever an activity depends on the weather.",
    answerGuidance: "Explain the unexpected change, your response, and what happened afterward.",
  },
  {
    id: "practice-speaking-interview-19",
    prompt: "What is one skill you would like to learn, and how would you practice it?",
    instructions: "Identify the skill and describe a realistic plan.",
    responseTimeSec: 45,
    sampleResponse: "I would like to learn basic video editing. I would begin with a free editing program and follow short lessons that explain how to trim clips and add captions. Then I would make a short video about a campus event and ask a friend for feedback. Working on a real project would help me practice each step with a clear goal.",
    answerGuidance: "Name a skill and give a practical sequence for learning it.",
  },
] as const;

const speakingRepeatQuestions = [
  {
    id: "practice-speaking-repeat-q-01",
    listeningScriptId: "practice-speaking-repeat-01",
    responseTimeSec: 10,
  },
  {
    id: "practice-speaking-repeat-q-02",
    listeningScriptId: "practice-speaking-repeat-02",
    responseTimeSec: 10,
  },
  {
    id: "practice-speaking-repeat-q-03",
    listeningScriptId: "practice-speaking-repeat-03",
    responseTimeSec: 10,
  },
  {
    id: "practice-speaking-repeat-q-04",
    listeningScriptId: "practice-speaking-repeat-04",
    responseTimeSec: 10,
  },
  {
    id: "practice-speaking-repeat-q-05",
    listeningScriptId: "practice-speaking-repeat-05",
    responseTimeSec: 11,
  },
  {
    id: "practice-speaking-repeat-q-06",
    listeningScriptId: "practice-speaking-repeat-06",
    responseTimeSec: 11,
  },
] as const;

export const practicePoolQuestions: PracticePoolQuestion[] = [
  ...readingQuestions,
  ...listeningQuestions,
  ...buildSentenceQuestions,
  ...emailQuestions,
  ...discussionQuestions,
  ...additionalSpeakingQuestions.map((question): PracticePoolQuestion => ({
    id: question.id,
    skill: "SPEAKING",
    questionType: "TAKE_AN_INTERVIEW",
    prompt: question.prompt,
    instructions: `${question.instructions} You have up to ${question.responseTimeSec} seconds.`,
    difficulty: "MEDIUM",
    metadata: {
      responseTimeSec: question.responseTimeSec,
      sampleResponse: question.sampleResponse,
      answerGuidance: question.answerGuidance,
    },
  })),
  ...extraSpeakingQuestions.map((question): PracticePoolQuestion => ({
    id: question.id,
    skill: "SPEAKING",
    questionType: "TAKE_AN_INTERVIEW",
    prompt: question.prompt,
    instructions: `${question.instructions} You have up to ${question.responseTimeSec} seconds.`,
    difficulty: "MEDIUM",
    metadata: {
      responseTimeSec: question.responseTimeSec,
      sampleResponse: question.sampleResponse,
      answerGuidance: question.answerGuidance,
    },
  })),
  ...speakingRepeatQuestions.map((question): PracticePoolQuestion => ({
    id: question.id,
    skill: "SPEAKING",
    questionType: "LISTEN_AND_REPEAT",
    prompt: "Listen carefully and repeat the sentence.",
    instructions: `Listen to the complete sentence and repeat it. You have up to ${question.responseTimeSec} seconds.`,
    difficulty: "MEDIUM",
    listeningScriptId: question.listeningScriptId,
    metadata: {
      responseTimeSec: question.responseTimeSec,
      answerGuidance: `Expected sentence: ${practicePoolScripts.find((script) => script.id === question.listeningScriptId)?.transcript ?? ""}`,
    },
  })),
];
