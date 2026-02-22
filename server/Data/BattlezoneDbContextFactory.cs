using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace Battlezone.Server.Data;

public class BattlezoneDbContextFactory : IDesignTimeDbContextFactory<BattlezoneDbContext>
{
    public BattlezoneDbContext CreateDbContext(string[] args)
    {
        // Ensure we load appsettings.json from the server project directory
        var configuration = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: false)
            .AddJsonFile("appsettings.Development.json", optional: true)
            .AddEnvironmentVariables()
            .Build();

        var connectionString = configuration.GetConnectionString("BattlezoneDb")
            ?? "Data Source=battlezone.db";

        var optionsBuilder = new DbContextOptionsBuilder<BattlezoneDbContext>();
        optionsBuilder.UseSqlite(connectionString);

        return new BattlezoneDbContext(optionsBuilder.Options);
    }
}
