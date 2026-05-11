import Ghostlogo from "../assets/images/Ghostlogo1.png";

const LoadingScreen = ({ text = "Loading..." }) => {
  return (
    <div className="min-h-screen bg-gradient-to-r from-black to-gray-900 flex items-center justify-center">
      <div className="flex flex-col items-center justify-center">
        <div className="relative mb-6">
          {/* Animated logo */}
          <img 
            src={Ghostlogo} 
            alt="Ghost Logo" 
            className="w-24 h-24 animate-bounce"
          />
        </div>
        <p className="text-gray-400 text-lg font-medium">{text}</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
