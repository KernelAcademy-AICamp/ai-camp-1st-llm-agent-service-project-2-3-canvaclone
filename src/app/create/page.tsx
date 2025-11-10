"use client";

import { useRouter } from "next/navigation";
import { Sparkles, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CreatePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <nav className="border-b bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/")}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
            <Sparkles className="w-8 h-8 text-purple-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            AI Design Generation
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Create stunning designs with the power of AI. Describe what you want, and watch it come to life.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 max-w-3xl mx-auto">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                What would you like to create?
              </label>
              <textarea
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                rows={4}
                placeholder="Example: A modern business card with a blue and white color scheme..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Style
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  <option>Modern</option>
                  <option>Minimalist</option>
                  <option>Vintage</option>
                  <option>Bold</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  <option>Social Media Post</option>
                  <option>Presentation</option>
                  <option>Document</option>
                  <option>Custom</option>
                </select>
              </div>
            </div>

            <Button className="w-full bg-purple-600 hover:bg-purple-700">
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Design
            </Button>
          </div>
        </div>

        <div className="mt-12 text-center text-sm text-gray-500">
          <p>This page will be populated with cloned design from URL</p>
        </div>
      </div>
    </div>
  );
}
