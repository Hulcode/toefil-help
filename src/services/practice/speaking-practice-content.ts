export type AdditionalSpeakingQuestion = {
  id: string;
  prompt: string;
  instructions: string;
  responseTimeSec: number;
  sampleResponse: string;
  answerGuidance: string;
};

export const additionalSpeakingQuestions: AdditionalSpeakingQuestion[] = [
  {
    id: "toefl-speaking-practice-01",
    prompt: "Describe a routine that helps you stay organized during a busy week.",
    instructions: "Explain what you do and why it is useful.",
    responseTimeSec: 45,
    sampleResponse: "At the beginning of each week, I write my classes, deadlines, and appointments in a calendar. Then I choose a few important tasks to complete each day. This routine helps me see when I have free time and prevents small assignments from being forgotten. I also leave some room for unexpected work, so the schedule stays realistic.",
    answerGuidance: "A clear response describes a specific routine and explains how it helps.",
  },
  {
    id: "toefl-speaking-practice-02",
    prompt: "Would you rather learn a new subject in a classroom or online? Explain your preference.",
    instructions: "State your choice and support it with reasons or an example.",
    responseTimeSec: 45,
    sampleResponse: "I would rather learn a new subject in a classroom. I can ask questions as soon as I become confused, and hearing other students' questions often helps me understand the topic from another perspective. For example, in a science course, a class discussion can connect an abstract idea to a practical example. Online materials are convenient, but I learn best through direct interaction.",
    answerGuidance: "A strong response states a preference and supports it with relevant details.",
  },
  {
    id: "toefl-speaking-practice-03",
    prompt: "Talk about a useful piece of advice someone gave you.",
    instructions: "Explain the advice, who gave it, and how it affected you.",
    responseTimeSec: 45,
    sampleResponse: "A teacher once advised me to start large assignments by making a small outline instead of waiting for a perfect idea. I used this advice on a research project that initially felt overwhelming. After listing the main steps, I could work on one part at a time and ask more focused questions. The project became easier to manage, and I now use the same approach for other challenging tasks.",
    answerGuidance: "Explain the advice and show its effect with a specific example.",
  },
  {
    id: "toefl-speaking-practice-04",
    prompt: "Describe a place in your community that you would recommend to a visitor.",
    instructions: "Identify the place and explain what a visitor can do there.",
    responseTimeSec: 45,
    sampleResponse: "I would recommend the public garden near the river. It has walking paths, shaded benches, and a small greenhouse with plants from different climates. Visitors can take a quiet walk, learn about local plants, or have a picnic near the water. I like it because it offers a peaceful break from the busy streets, and it is easy to reach by bus.",
    answerGuidance: "Name a place and give concrete details about why it is worth visiting.",
  },
  {
    id: "toefl-speaking-practice-05",
    prompt: "Some people prefer to plan trips carefully, while others make plans as they go. Which do you prefer?",
    instructions: "Choose one approach and explain your reasons.",
    responseTimeSec: 45,
    sampleResponse: "I prefer to plan the main parts of a trip in advance. Booking transportation and a place to stay gives me confidence that the important details are settled. I still leave free time for unexpected discoveries, such as a local event or an interesting café. This balance helps me avoid stressful problems without making every hour feel scheduled.",
    answerGuidance: "Make your preference clear and explain how it works for you.",
  },
  {
    id: "toefl-speaking-practice-06",
    prompt: "Describe a challenge you faced while learning something new and how you handled it.",
    instructions: "Give a specific example and explain what you did.",
    responseTimeSec: 45,
    sampleResponse: "When I started learning a musical instrument, I found it difficult to change chords smoothly. Practicing the whole song repeatedly was frustrating, so I slowed down and worked on the two difficult transitions separately. I practiced them for a few minutes each day and gradually increased the speed. This approach helped me improve and taught me to break difficult skills into smaller parts.",
    answerGuidance: "Describe the challenge, the steps you took, and the result.",
  },
  {
    id: "toefl-speaking-practice-07",
    prompt: "Do you think students learn more from working alone or working with a group?",
    instructions: "Give your opinion and support it with an example.",
    responseTimeSec: 45,
    sampleResponse: "I think students can learn more in a group when the assignment involves solving a complex problem. Each person may notice a different detail, and explaining an idea to classmates can reveal whether you truly understand it. In a biology project, my group compared our observations and caught an error that I had missed. Individual study is still useful for reviewing, but discussion can deepen understanding.",
    answerGuidance: "State an opinion and connect it to a relevant example.",
  },
  {
    id: "toefl-speaking-practice-08",
    prompt: "Describe a skill you use often and explain how you developed it.",
    instructions: "Give examples of when you use the skill.",
    responseTimeSec: 45,
    sampleResponse: "One skill I use often is taking organized notes. I developed it by reviewing my notes after class and rewriting only the main ideas in a clear outline. This helped me notice which details supported each concept and which questions I still needed to ask. I now use the same method in lectures and meetings, and it makes preparing for exams much more efficient.",
    answerGuidance: "Name the skill, explain how you developed it, and describe its value.",
  },
  {
    id: "toefl-speaking-practice-09",
    prompt: "Would you rather spend a free afternoon outdoors or at home? Why?",
    instructions: "Choose one option and give supporting details.",
    responseTimeSec: 45,
    sampleResponse: "I would rather spend a free afternoon outdoors, especially if the weather is comfortable. A walk in a park gives me a chance to move around and take a break from screens. I might bring a book and read on a bench, so the afternoon can still feel quiet and relaxing. Being outside usually improves my mood and helps me return to my work with more energy.",
    answerGuidance: "Clearly choose an option and provide reasons that develop the choice.",
  },
  {
    id: "toefl-speaking-practice-10",
    prompt: "Talk about a time you worked with someone to solve a problem.",
    instructions: "Describe the problem, your contribution, and the outcome.",
    responseTimeSec: 45,
    sampleResponse: "For a class presentation, my partner and I discovered that our survey results were incomplete the evening before it was due. I suggested that we contact the participants who had not responded and prepare a backup explanation of the missing data. My partner organized the results while I wrote the explanation. We finished on time and presented the limitations honestly, which made our conclusions more reliable.",
    answerGuidance: "Explain the shared problem, what you contributed, and how it ended.",
  },
  {
    id: "toefl-speaking-practice-11",
    prompt: "Some students prefer early morning classes, while others prefer afternoon classes. Which would you choose?",
    instructions: "Explain how your choice fits your daily routine.",
    responseTimeSec: 45,
    sampleResponse: "I would choose morning classes because I am most focused early in the day. Once I have attended class, I can use the afternoon to review notes, visit the library, or meet with classmates. This schedule also gives me flexibility if an assignment takes longer than expected. Although getting up early requires planning, I find that I do better work when I finish important tasks before the evening.",
    answerGuidance: "Choose a schedule and explain how it supports your learning or routine.",
  },
  {
    id: "toefl-speaking-practice-12",
    prompt: "Describe a book, film, or program that taught you something interesting.",
    instructions: "Explain what you learned and why it stayed with you.",
    responseTimeSec: 45,
    sampleResponse: "A documentary about ocean ecosystems taught me how closely coastal communities depend on healthy wetlands. It showed how wetlands can reduce the effects of ordinary storms while also supporting wildlife. I remember it because the film combined scientific explanations with interviews from local residents. After watching it, I paid more attention to how environmental decisions affect both nature and people's daily lives.",
    answerGuidance: "Identify the work and describe a specific idea you learned from it.",
  },
  {
    id: "toefl-speaking-practice-13",
    prompt: "Do you prefer to solve problems immediately or take time to think first?",
    instructions: "Describe your approach and when it works well.",
    responseTimeSec: 45,
    sampleResponse: "I usually take a little time to think before solving an important problem. A short pause helps me identify what I know, what information is missing, and which options are realistic. For example, when a group project schedule changed, I listed the remaining tasks before suggesting a new plan. For a small urgent issue, I act quickly, but careful thought is more useful when several people or deadlines are involved.",
    answerGuidance: "Explain your usual approach and include a situation that demonstrates it.",
  },
  {
    id: "toefl-speaking-practice-14",
    prompt: "What is one change that would improve your school or community?",
    instructions: "Describe the change and explain who would benefit.",
    responseTimeSec: 45,
    sampleResponse: "I would add more quiet study spaces that stay open in the evening. Many students have jobs or long commutes and cannot use the library during the day. A few reserved rooms with reliable internet would give them a place to work between classes or after work. The school could begin with one building and ask students how often the rooms are used before expanding the program.",
    answerGuidance: "Propose a practical change, identify who benefits, and explain its impact.",
  },
];
