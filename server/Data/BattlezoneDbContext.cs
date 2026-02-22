using Battlezone.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace Battlezone.Server.Data;

public class BattlezoneDbContext : DbContext
{
    public BattlezoneDbContext(DbContextOptions<BattlezoneDbContext> options)
        : base(options)
    {
    }

    public DbSet<Player> Players => Set<Player>();
}
