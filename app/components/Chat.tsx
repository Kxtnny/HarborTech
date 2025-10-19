'use client';

import { useState } from 'react';
import { Message } from '../types';

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const newMessage: Message = { role: 'user', content: input };
    setMessages((prev) => [...prev, newMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [...messages, newMessage],
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch response');
      }

      const data = await response.json();
      // New API shape: { structured, text, raw }
      let assistantContent = '';
      if (data.structured) {
        // Build a natural response from the structured data
        assistantContent = data.structured.message || '';
        
        if (data.structured.career_path) {
          assistantContent += `\n\nCareer Path: ${data.structured.career_path}`;
        }
        
        if (data.structured.development) {
          if (data.structured.development.skills.length > 0) {
            assistantContent += '\n\nKey skills to develop:';
            data.structured.development.skills.forEach((skill: string) => {
              assistantContent += `\n• ${skill}`;
            });
          }
          
          if (data.structured.development.actions.length > 0) {
            assistantContent += '\n\nNext steps:';
            data.structured.development.actions.forEach((action: string) => {
              assistantContent += `\n• ${action}`;
            });
          }
        }
      } else if (data.text) {
        assistantContent = data.text;
      } else if (data.raw && data.raw.choices && data.raw.choices[0]) {
        const rawChoice = data.raw.choices[0];
        assistantContent = (rawChoice.message && rawChoice.message.content) || JSON.stringify(rawChoice);
      } else {
        assistantContent = 'Sorry, I could not get a response.';
      }

      const assistantMessage: Message = { role: 'assistant', content: assistantContent };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-3xl mx-auto p-4">
      <header className="mb-6 text-center">
        <h1 className="text-3xl font-bold text-blue-700 tracking-wide">
          HarborTech
        </h1>
        <p className="text-gray-500 mt-2">Your AI Career Advisor</p>
      </header>
      <div className="flex-1 overflow-y-auto mb-4 space-y-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`p-4 rounded-lg ${
              message.role === 'user'
                ? 'bg-blue-500 text-white ml-auto'
                : 'bg-gray-100 text-gray-800'
            } max-w-[80%] whitespace-pre-wrap`}
          >
            {message.content}
          </div>
        ))}
        {isLoading && (
          <div className="bg-gray-200 text-gray-800 p-4 rounded-lg max-w-[80%]">
            Thinking...
          </div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black placeholder-gray-400"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}