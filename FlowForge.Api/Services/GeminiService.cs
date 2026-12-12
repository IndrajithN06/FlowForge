using System.Net.Http.Json;
using System.Text.Json;

namespace FlowForge.Api.Services;

public class GeminiService(HttpClient http, IConfiguration config)
{
    private readonly string _apiKey = config["Gemini:ApiKey"]
        ?? throw new InvalidOperationException("Gemini:ApiKey not configured.");

    public async Task<string> GenerateAsync(string systemPrompt, string userInput)
    {
        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={_apiKey}";

        var body = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new { text = $"{systemPrompt}\n\n---\nInput:\n{userInput}" }
                    }
                }
            }
        };

        var response = await http.PostAsJsonAsync(url, body);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        return json
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString() ?? "";
    }
}
