using Battlezone.Server.Data;
using Battlezone.Server.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Battlezone.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PlayersController : ControllerBase
{
    private readonly BattlezoneDbContext _db;

    public PlayersController(BattlezoneDbContext db)
    {
        _db = db;
    }

    // GET: /api/players
    [HttpGet]
    public async Task<ActionResult<List<Player>>> GetAll()
    {
        var players = await _db.Players
            .OrderByDescending(p => p.Score)
            .ToListAsync();

        return Ok(players);
    }

    // GET: /api/players/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Player>> GetById(int id)
    {
        var player = await _db.Players.FindAsync(id);
        if (player is null) return NotFound();
        return Ok(player);
    }

    public record CreatePlayerRequest(string Name, int Score);

    // POST: /api/players
    [HttpPost]
    public async Task<ActionResult<Player>> Create(CreatePlayerRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Name is required.");

        var player = new Player
        {
            Name = request.Name.Trim(),
            Score = request.Score
        };

        _db.Players.Add(player);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = player.Id }, player);
    }

    // PUT: /api/players/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, CreatePlayerRequest request)
    {
        var player = await _db.Players.FindAsync(id);
        if (player is null) return NotFound();

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Name is required.");

        player.Name = request.Name.Trim();
        player.Score = request.Score;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE: /api/players/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var player = await _db.Players.FindAsync(id);
        if (player is null) return NotFound();

        _db.Players.Remove(player);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
