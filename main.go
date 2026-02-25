package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
)

// Response is the structure for our JSON response.
type Response struct {
	Message string `json:"message"`
}

// helloHandler handles requests to the /api/hello endpoint.
func helloHandler(w http.ResponseWriter, r *http.Request) {
	// Set CORS headers to allow requests from our React frontend during local development.
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Content-Type", "application/json")

	// We only handle GET requests for this endpoint.
	if r.Method != http.MethodGet {
		http.Error(w, "Method is not supported.", http.StatusMethodNotAllowed)
		return
	}

	// Get the 'name' query parameter from the URL.
	name := r.URL.Query().Get("name")
	if name == "" {
		name = "World" // Default name if not provided
	}

	// Create the response data.
	response := Response{
		Message: fmt.Sprintf("hello %s", name),
	}

	// Encode the response struct to JSON and write it to the response writer.
	if err := json.NewEncoder(w).Encode(response); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
	}
}

func main() {
	http.HandleFunc("/api/hello", helloHandler)
	fmt.Println("Go server starting on port 8080...")
	log.Fatal(http.ListenAndServe(":8080", nil))
}