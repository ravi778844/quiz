const express = require("express");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
const cors = require("cors");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(bodyParser.json());
app.use(cors());

// Sample questions (10 questions = 20 marks)
const questions = [
  { id: 1, question: "2 + 2 = ?", answer: "4" },
  { id: 2, question: "Capital of India?", answer: "Delhi" },
  { id: 3, question: "5 x 3 = ?", answer: "15" },
  { id: 4, question: "Square root of 16?", answer: "4" },
  { id: 5, question: "10 / 2 = ?", answer: "5" },
  { id: 6, question: "Capital of USA?", answer: "Washington" },
  { id: 7, question: "7 + 6 = ?", answer: "13" },
  { id: 8, question: "Largest planet?", answer: "Jupiter" },
  { id: 9, question: "Opposite of Hot?", answer: "Cold" },
  { id: 10, question: "2^3 = ?", answer: "8" },
];

// Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "ravi778844@gmail.com", // replace with your Gmail
    pass: "arqn rrwa ybza epto", // replace with your app password
  },
});

// Route: get questions
app.get("/questions", (req, res) => {
  res.json(questions.map((q) => ({ id: q.id, question: q.question })));
});

// Route: submit answers
app.post("/submit", async (req, res) => {
  const { candidateEmail, answers, timeTaken } = req.body;
  let score = 0;

  // Calculate score (2 marks per correct answer)
  questions.forEach((q, i) => {
    if (
      answers[i] &&
      answers[i].trim().toLowerCase() === q.answer.toLowerCase()
    ) {
      score += 2;
    }
  });

  let status = "rejected";

  // Selection logic: score >= 18 AND time > 1 min
  if (score >= 18 && timeTaken > 1) {
    status = "selected";

    // Create PDF of attempted quiz
    const pdfPath = path.join(__dirname, `quiz_${Date.now()}.pdf`);
    const doc = new PDFDocument();
    doc.pipe(fs.createWriteStream(pdfPath));

    doc.fontSize(18).text("Candidate Quiz Attempt", { underline: true });
    doc.moveDown();
    doc.fontSize(14).text(`Candidate Email: ${candidateEmail}`);
    doc.text(`Score: ${score}/20`);
    doc.text(
      `Time Taken: ${Math.floor(timeTaken)} min ${Math.round(
        (timeTaken % 1) * 60
      )} sec`
    );
    doc.moveDown();

    questions.forEach((q, i) => {
      doc.text(`${q.id}. ${q.question}`);
      doc.text(`Candidate Answer: ${answers[i] || "Not answered"}`);
      doc.moveDown();
    });

    doc.end();

    // Wait for PDF file to finish writing
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Send candidate email
    await transporter.sendMail({
      from: "ravi778844@gmail.com",
      to: candidateEmail,
      subject: "Assessment Result - Selected",
      text: "Dear candidate - Congratulations! You are selected.",
      // attachments: [{ filename: "attempted_quiz.pdf", path: pdfPath }],
    });

    // Send HR email (with PDF)
    await transporter.sendMail({
      from: "ravi778844@gmail.com",
      to: "raviguptarg912000@gmail.com", // HR email
      subject: "Candidate Selected",
      text: `Candidate ${candidateEmail} scored ${score}/20 in ${Math.floor(
        timeTaken
      )} min ${Math.round((timeTaken % 1) * 60)} sec and is selected.`,
      attachments: [{ filename: "attempted_quiz.pdf", path: pdfPath }],
    });

    // Delete PDF after sending
    fs.unlink(pdfPath, (err) => {
      if (err) console.log(err);
    });
  } else {
    // Rejection email
    await transporter.sendMail({
      from: "ravi778844@gmail.com",
      to: candidateEmail,
      subject: "Assessment Result - Rejected",
      text: "Dear candidate - Sorry, you are rejected.",
    });
  }

  // Send response to frontend
  res.json({ status, score });
});

// Start server
app.listen(3000, () => {
  console.log("✅ Server running at http://localhost:3000");
});
