const express = require("express");
const app = express();
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

app.use(cors());
app.use(express.json());

// -------------------- SERVE FRONTEND --------------------
app.use(express.static(path.join(__dirname, "dist")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

const server = http.createServer(app);

// -------------------- SOCKET.IO CONFIG --------------------
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// -------------------- SERVER START --------------------
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// -------------------- POLLING STATE --------------------
let currentQuestion = null;
const connectedStudents = new Map();

// -------------------- SOCKET EVENTS --------------------
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);
  
  // Send current question to newly connected clients
  if (currentQuestion) {
    socket.emit("new-question", currentQuestion);
  }

  // -------------------- TEACHER ASK QUESTION --------------------
  socket.on("teacher-ask-question", (questionData) => {
    const question = {
      question: questionData.question,
      options: questionData.options,
      optionsFrequency: {},
      results: {},
      answered: false,
      timer: questionData.timer,
    };

    question.options.forEach((option) => {
      question.optionsFrequency[option] = 0;
      question.results[option] = 0;
    });

    currentQuestion = question;

    // Reset students vote state
    connectedStudents.forEach((student) => {
      student.voted = false;
    });

    io.emit("student-vote-validation", [...connectedStudents.values()]);
    io.emit("new-question", currentQuestion);

    // -------------------- TIMER --------------------
    setTimeout(() => {
      if (!currentQuestion.answered) {
        const totalVotes = Object.values(
          currentQuestion.optionsFrequency
        ).reduce((a, b) => a + b, 0);

        Object.keys(currentQuestion.optionsFrequency).forEach((opt) => {
          currentQuestion.results[opt] =
            totalVotes === 0
              ? 0
              : (currentQuestion.optionsFrequency[opt] / totalVotes) * 100;
        });

        currentQuestion.answered = true;
        io.emit("new-question", currentQuestion);
      }
    }, questionData.timer * 1000);
  });

  // -------------------- STUDENT VOTE --------------------
  socket.on("handle-polling", ({ option }) => {
    if (
      currentQuestion &&
      !currentQuestion.answered &&
      currentQuestion.options.includes(option)
    ) {
      currentQuestion.optionsFrequency[option] += 1;

      const totalVotes = Object.values(currentQuestion.optionsFrequency).reduce(
        (a, b) => a + b,
        0
      );

      Object.keys(currentQuestion.optionsFrequency).forEach((opt) => {
        currentQuestion.results[opt] =
          (currentQuestion.optionsFrequency[opt] / totalVotes) * 100;
      });

      const student = connectedStudents.get(socket.id);
      if (student) {
        student.voted = true;
        connectedStudents.set(socket.id, student);
      }

      io.emit("student-vote-validation", [...connectedStudents.values()]);
      io.emit("new-question", currentQuestion);
    }
  });

  // -------------------- STUDENT SET NAME --------------------
  socket.on("student-set-name", ({ name }) => {
    connectedStudents.set(socket.id, {
      name,
      socketId: socket.id,
      voted: false,
    });

    io.emit("student-vote-validation", [...connectedStudents.values()]);

    // Send current question immediately (extra safety)
    if (currentQuestion) {
      socket.emit("new-question", currentQuestion);
    }
  });

  // -------------------- DISCONNECT --------------------
  socket.on("disconnect", () => {
    connectedStudents.delete(socket.id);
    io.emit("student-vote-validation", [...connectedStudents.values()]);
  });
});
