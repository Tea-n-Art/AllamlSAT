# Gemini Prompt — paste this into Gemini after attaching gemini_questions.pdf

---

I've attached a PDF with 442 SAT practice questions. Each question has an ID in the header (e.g. "ID: bbpt1_Math_5"), the question text, answer choices, and the correct answer already marked.

For every question, write a step-by-step explanation. Return your response as a single markdown file I can download, using this exact format:

---
ID: bbpt1_Math_5
EXPLANATION: Plain text explanation here. No bullet points, no bold, no markdown inside this field. Under 250 words.
GRAPH: none
---
ID: bbpt10_Math_8
EXPLANATION: Plain text explanation here.
GRAPH: dotplot | Data Set A: 2,3,3,4,4,4,5,5,5,5,6,6,6,7,7,8 | Data Set B: 1,2,3,4,4,5,5,5,5,6,6,7,8,9,10,11 | xLabel: Value
---

For the GRAPH field, use one of these formats depending on the question:

If the question references a histogram, dot plot, bar chart, scatter plot, or line graph that is visible in the PDF:
  GRAPH: bar | labels: 0-5,5-10,10-15,15-20,20-25,25-30 | data: 18,14,9,5,3,1 | xLabel: Points | yLabel: Players | title: Points per Player
  GRAPH: dotplot | Dataset Name: 1,2,3,4,4,5,5,6 | xLabel: Value
  GRAPH: scatter | x: 1,2,3,4,5,6,7,8,9,10 | y: 2,3,5,6,8,9,11,12,14,15 | bestfit: true | xLabel: x | yLabel: y
  GRAPH: line | labels: 2010,2011,2012,2013,2014,2015,2016,2017,2018 | data: 5,8,10,15,20,40,12,6,4 | xLabel: Year | yLabel: Percent

If the question references equations to graph on a coordinate plane:
  GRAPH: desmos | y=x+20 | y=8x

If the question has no graph:
  GRAPH: none

For Math: show every calculation step, name the formula used, verify by substituting back, mention the most common student mistake.

For Reading & Writing: quote the passage text that supports the correct answer, explain why the correct answer works, explain why each wrong answer fails.

End every explanation with: Does that make sense? Feel free to ask me any follow-up questions in the chat!

Process all 442 questions. When finished, provide the output as a downloadable .md file.
