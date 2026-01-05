import React, { useState, useEffect } from "react";
import { ProgressBar } from "react-bootstrap";
import { getVariant } from "../utils/util";
import socket from "../utils/socket";
import tower from "../assets/tower-icon.png";

const PollingResult = () => {
  const [currentQuestion, setCurrentQuestion] = useState(null);

  useEffect(() => {
    const handleNewQuestion = (question) => {
      setCurrentQuestion(question);
    };

    socket.on("new-question", handleNewQuestion);

    return () => {
      socket.off("new-question", handleNewQuestion);
    };
  }, []);

  if (!currentQuestion) return null;

  return (
    <div className="border border-[#6edff6] bg-[#134652] mb-12">
      <h2 className="text-center flex justify-center font-bold text-3xl items-center">
        <img src={tower} alt="" width="20" height="20" className="mr-5" />
        Live Results
      </h2>

      <div className="border-t border-[#6edff6] w-full">
        {Object.entries(currentQuestion.optionsFrequency).map(([option]) => {
          const percentage = parseInt(currentQuestion.results?.[option]) || 0;

          return (
            <div key={option} className="m-4">
              <ProgressBar
                now={percentage}
                label={
                  <span className="text-xl text-black font-semibold">
                    {option} {percentage}%
                  </span>
                }
                variant={getVariant(percentage)}
                animated={getVariant(percentage) !== "success"}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PollingResult;
