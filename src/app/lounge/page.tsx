"use client";

import { useRouter } from "next/navigation";
import { Users, ArrowLeft, TrendingUp, Clock, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoungePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="border-b bg-white">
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
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Design Lounge
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Discover, share, and get inspired by designs from the community.
          </p>
        </div>

        <div className="flex gap-4 mb-8">
          <Button variant="outline" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Trending
          </Button>
          <Button variant="outline" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Recent
          </Button>
          <Button variant="outline" className="flex items-center gap-2">
            <Heart className="w-4 h-4" />
            Following
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-video bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                <span className="text-gray-400 text-sm">Design Preview {i}</span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-2">Design Title {i}</h3>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Users className="w-4 h-4" />
                  <span>by Designer Name</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center text-sm text-gray-500">
          <p>This page will be populated with cloned design from URL</p>
        </div>
      </div>
    </div>
  );
}
