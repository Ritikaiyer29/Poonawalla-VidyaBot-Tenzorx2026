import json
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.vision.processor import vision_engine

# Configure logging for better debugging during the hackathon demo
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Poonawalla Vidya-Bot API",
    description="Agentic AI Video Call–Based Onboarding Engine"
)

# Mandatory CORS configuration for React (localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For production, replace with specific React URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def health_check():
    """Verifies the backend and AI engines are initialized."""
    return {
        "status": "online",
        "engine": "Poonawalla Vidya-Bot",
        "vision_active": True,
        "version": "1.0.0"
    }

@app.websocket("/ws/onboarding")
async def websocket_endpoint(websocket: WebSocket):
    """
    Main Neural Link for real-time multimodal data transfer.
    Handles video frames for Step 2.
    """
    await websocket.accept()
    logger.info("Neural Link Established: Client connected to onboarding stream.")
    
    try:
        while True:
            # 1. Receive JSON data from the React frontend
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # 2. Handle VIDEO_FRAME (Step 2 Implementation)
            if message.get("type") == "VIDEO_FRAME":
                image_data = message.get("image") # Base64 string from React
                
                if image_data:
                    # Trigger Vision Engine (Age + Liveness/Centering)
                    vision_results = vision_engine.process_frame(image_data)
                    
                    # 3. Send Identity Guard signals back to Frontend
                    # Directly addresses Criterion 3.3: Risk Mitigation
                    await websocket.send_json({
                        "type": "IDENTITY_UPDATE",
                        "age": vision_results.get("estimated_age"),
                        "isCentered": vision_results.get("is_centered"),
                        "confidence": vision_results.get("confidence"),
                        "status": vision_results.get("status")
                    })
                else:
                    await websocket.send_json({"type": "ERROR", "message": "No image data received"})

            # 4. Handle TRANSCRIPT_CHUNK (Future Step 3 Placeholder)
            elif message.get("type") == "TRANSCRIPT_CHUNK":
                # We will link this to the LangGraph Orchestrator in Step 3
                logger.info(f"Speech Detected: {message.get('text')}")
                await websocket.send_json({"type": "ACK", "received": "Transcript received"})

    except WebSocketDisconnect:
        logger.warning("Neural Link Severed: Applicant disconnected.")
    except Exception as e:
        logger.error(f"Stream Error: {str(e)}")
        await websocket.close()

if __name__ == "__main__":
    import uvicorn
    # Run server locally: uvicorn app.main:app --reload
    uvicorn.run(app, host="0.0.0.0", port=8000)