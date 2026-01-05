import React, { useState, useEffect } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { ProgressBar, Button } from "react-bootstrap";
import tower from "../assets/tower-icon.png";
import socket from "../utils/socket";
import { getVariant } from "../utils/util";

const Student = () => {
  const [name, setName] = useState("");
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [showQuestion, setShowQuestion] = useState(false);
  const [selectedOption, setSelectedOption] = useState("");
  const [connectedStudents, setConnectedStudents] = useState(null);
  const [votingValidation, setVotingValidation] = useState(false);

  // -------------------- SOCKET LISTENERS --------------------
  useEffect(() => {
    const storedName = localStorage.getItem("studentName");

    if (storedName) {
      setName(storedName);
      setShowQuestion(true);
      socket.emit("student-set-name", { name: storedName });
    }

    const handleNewQuestion = (question) => {
      setCurrentQuestion(question);
      setShowQuestion(true);
      setSelectedOption("");

      setTimeout(() => {
        setShowQuestion(false);
      }, question.timer * 1000);
    };

    const handleStudentVoteValidation = (students) => {
      setConnectedStudents(students);
    };

    socket.on("new-question", handleNewQuestion);
    socket.on("student-vote-validation", handleStudentVoteValidation);

    return () => {
      socket.off("new-question", handleNewQuestion);
      socket.off("student-vote-validation", handleStudentVoteValidation);
    };
  }, []);

  // -------------------- SUBMIT NAME --------------------
  const handleSubmit = () => {
    if (!name.trim()) return;

    localStorage.setItem("studentName", name);
    socket.emit("student-set-name", { name });
    setShowQuestion(true);
  };

  // -------------------- SUBMIT POLL --------------------
  const handlePolling = () => {
    if (!selectedOption) return;

    socket.emit("handle-polling", {
      option: selectedOption,
    });
  };

  // -------------------- VOTE VALIDATION --------------------
  useEffect(() => {
    if (!connectedStudents) return;

    const found = connectedStudents.find(
      (student) => student.socketId === socket.id
    );

    if (found) {
      setVotingValidation(found.voted);
    }
  }, [connectedStudents]);

  return (
    <div className="flex justify-center w-full p-40">
      {showQuestion && name ? (
        <div className="w-full border border-[#6edff6] bg-[#134652]">
          <h1 className="text-center text-3xl font-bold">
            Welcome, {name}
          </h1>

          {currentQuestion ? (
            !currentQuestion.answered || !votingValidation ? (
              <div className="border-t border-[#6edff6] p-12">
                <h2 className="text-xl font-bold">
                  Question: {currentQuestion.question}
                </h2>

                {currentQuestion.options.map((option, index) => (
                  <div
                    key={index}
                    className={`flex justify-between my-4 h-6 p-4 cursor-pointer items-center rounded-md 
                    ${
                      selectedOption === option
                        ? "border-2 border-green-500"
                        : "border border-[#6edff6]"
                    } hover:bg-gray-300 hover:text-black`}
                    onClick={() => setSelectedOption(option)}
                  >
                    {option}
                  </div>
                ))}

                <Button
                  className="h-10 bg-green-600 w-1/5 rounded-lg font-semibold"
                  onClick={handlePolling}
                  disabled={!selectedOption}
                >
                  Submit
                </Button>
              </div>
            ) : (
              <div className="mt-12 mb-12 border border-[#6edff6] bg-[#134652]">
                <h2 className="text-center font-bold text-xl flex justify-center m-3">
                  <img
                    src={tower}
                    alt=""
                    width="20"
                    height="20"
                    className="mr-5"
                  />
                  Live Results
                </h2>

                <ul className="border-t border-[#6edff6] w-full">
                  {Object.entries(
                    currentQuestion.optionsFrequency
                  ).map(([option]) => (
                    <div key={option} className="m-4">
                      <ProgressBar
                        now={parseInt(currentQuestion.results[option]) || 0}
                        label={
                          <span className="text-xl text-black font-semibold">
                            {option}{" "}
                            {parseInt(currentQuestion.results[option]) || 0}%
                          </span>
                        }
                        variant={getVariant(
                          parseInt(currentQuestion.results[option])
                        )}
                        animated={
                          getVariant(
                            parseInt(currentQuestion.results[option])
                          ) !== "success"
                        }
                      />
                    </div>
                  ))}
                </ul>
              </div>
            )
          ) : (
            <h1 className="flex justify-center font-bold text-xl m-20">
              Waiting for question...
            </h1>
          )}
        </div>
      ) : (
        <div className="flex w-full justify-center flex-col items-center gap-y-4">
          <h2 className="text-2xl font-bold">
            Enter your name to participate
          </h2>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className="w-[45%] h-10 p-2.5 border border-[#0dcaf0] rounded-md bg-[#2a444a] outline-none text-white"
          />

          <Button
            className="bg-blue-600 h-10 w-1/5 rounded-lg font-semibold"
            onClick={handleSubmit}
          >
            Submit
          </Button>
        </div>
      )}
    </div>
  );
};

export default Student;
