import React, { useState } from "react";
import PollingResult from "./PollingResult";
import { Button } from "react-bootstrap";
import socket from "../utils/socket";

const Teacher = () => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState([""]);
  const [questionPublished, setQuestionPublished] = useState(false);
  const [timer, setTimer] = useState(60);

  const askQuestion = () => {
    const questionData = {
      question,
      options: options.filter((option) => option.trim() !== ""),
      timer,
    };

    if (question && questionData.options.length) {
      socket.emit("teacher-ask-question", questionData);
      setQuestionPublished(true);
    }
  };

  const addOption = () => {
    setOptions([...options, ""]);
  };

  const updateOption = (index, value) => {
    const updatedOptions = [...options];
    updatedOptions[index] = value;
    setOptions(updatedOptions);
  };

  const askAnotherQuestion = () => {
    setQuestionPublished(false);
    setQuestion("");
    setOptions([""]);
    setTimer(60);
  };

  return (
    <div className="w-[60%] h-[80vh] text-white">
      <h1 className="text-3xl font-bold mb-5">Teacher Interface</h1>

      {questionPublished ? (
        <>
          <PollingResult />
          <Button
            className="bg-green-600 rounded-lg h-10 w-1/4 font-semibold"
            onClick={askAnotherQuestion}
          >
            Ask Another Question ?
          </Button>
        </>
      ) : (
        <div className="flex flex-col gap-y-4">
          <label>Enter Question</label>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Enter question..."
            className="w-[50%] h-24 border border-[#0dcaf0] bg-[#2a444a] outline-none text-white rounded-md p-2.5"
          />

          <label>Enter Options:</label>

          {options.map((option, index) => (
            <input
              key={index}
              type="text"
              value={option}
              onChange={(e) => updateOption(index, e.target.value)}
              placeholder={`Option ${index + 1}`}
              className="w-[35%] h-11 p-3 border border-[#0dcaf0] rounded-md bg-[#2a444a] outline-none text-white"
            />
          ))}

          <div className="flex justify-between">
            <Button
              className="bg-green-600 rounded-lg h-10 w-1/4 font-semibold"
              onClick={addOption}
            >
              Add another option +
            </Button>

            <input
              className="text-black"
              type="number"
              value={timer}
              onChange={(e) => setTimer(Number(e.target.value))}
            />

            <Button
              className="bg-blue-600 rounded-lg h-10 w-1/4 font-semibold"
              onClick={askQuestion}
            >
              Ask Question
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Teacher;
