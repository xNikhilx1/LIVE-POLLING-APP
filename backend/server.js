const express = require("express");
const app = express();
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// -------------------- SOCKET.IO CONFIG --------------------
const io = new Server(server, {
  cors: {
    origin: "*", // allow all for local testing
    methods: ["GET", "POST"],
  },
});

// -------------------- SERVER START --------------------
const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// -------------------- POLLING DATA --------------------
let currentQuestion = {};
const connectedStudents = new Map();

// -------------------- SOCKET EVENTS --------------------
io.on("connection", (socket) => {
  console.log("Socket.io connected:", socket.id);

  // Teacher asks a question
  socket.on("teacher-ask-question", (questionData) => {
    const question = {
      question: questionData.question,
      options: questionData.options,
      optionsFrequency: {},
      answered: false,
      results: {},
      timer: questionData.timer,
    };

    question.options.forEach((option) => {
      question.optionsFrequency[option] = 0;
    });

    currentQuestion = question;
    io.emit("new-question", question);

    // Timer handling
    setTimeout(() => {
      if (!currentQuestion.answered) {
        const totalResponses = Object.values(
          currentQuestion.optionsFrequency
        ).reduce((acc, ans) => acc + ans, 0);

        Object.keys(currentQuestion.optionsFrequency).forEach((option) => {
          const percentage =
            totalResponses === 0
              ? 0
              : (currentQuestion.optionsFrequency[option] / totalResponses) *
                100;

          currentQuestion.results[option] = percentage;
        });

        currentQuestion.answered = true;
        io.emit("polling-results", currentQuestion.results);
      }
    }, questionData.timer * 1000);
  });

  // Student submits vote
  socket.on("handle-polling", ({ option }) => {
    if (currentQuestion.options?.includes(option)) {
      currentQuestion.optionsFrequency[option] += 1;

      const totalResponses = Object.values(
        currentQuestion.optionsFrequency
      ).reduce((acc, ans) => acc + ans, 0);

      Object.keys(currentQuestion.optionsFrequency).forEach((opt) => {
        currentQuestion.results[opt] =
          (currentQuestion.optionsFrequency[opt] / totalResponses) * 100;
      });

      const student = connectedStudents.get(socket.id);
      if (student) {
        student.voted = true;
        connectedStudents.set(socket.id, student);
        io.emit("student-vote-validation", [...connectedStudents.values()]);
      }

      io.emit("polling-results", currentQuestion.results);
    }
  });

  // Student sets name
  socket.on("student-set-name", ({ name }) => {
    const student = {
      name,
      socketId: socket.id,
      voted: false,
    };

    connectedStudents.set(socket.id, student);
    console.log(`Student connected: ${name}`);

    io.emit("student-connected", [...connectedStudents.values()]);
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    connectedStudents.delete(socket.id);
    io.emit("student-disconnected", [...connectedStudents.values()]);
  });
});
