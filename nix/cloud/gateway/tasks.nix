{ref, ...}: let
  project = ref.vars.project_id;
  location = ref.vars.region;
  tasks = ["post-connect" "post-testimonial-request" "leads-find" "leads-sync-angles" "leads-sync-portfolio"];

  genAttrs = names: f:
    builtins.listToAttrs (builtins.map (n: {
        name = n;
        value = f n;
      })
      names);
in {
  resource = {
    google_cloud_tasks_queue = genAttrs tasks (name: {
      inherit location;
      name = "${project}-${name}";

      http_target = {
        http_method = "POST";

        uri_override = {
          host = "\${trimprefix(data.google_cloud_run_v2_service.srv-internal.uri, \"https://\")}";
        };

        oidc_token = {
          service_account_email = "\${data.google_service_account.services.email}";
          audience = "\${data.google_cloud_run_v2_service.srv-internal.uri}";
        };
      };

      retry_config = {
        max_attempts = 5;
        max_backoff = "300s";
        min_backoff = "10s";
        max_doublings = 4;
      };
    });

    google_cloud_tasks_queue_iam_member = genAttrs tasks (name: {
      inherit location;
      name = "\${google_cloud_tasks_queue.${name}.name}";
      role = "roles/cloudtasks.enqueuer";
      member = "serviceAccount:\${data.google_service_account.runtime.email}";
    });

    google_cloud_scheduler_job =
      builtins.mapAttrs (name: {
        hour,
        path,
      }: {
        inherit project;
        region = location;
        name = "${project}-${name}";
        schedule = "0 ${hour} * * 1";
        time_zone = "UTC";
        attempt_deadline = "1800s";
        depends_on = ["google_project_service.cloudscheduler"];

        retry_config = {
          retry_count = 5;
          min_backoff_duration = "10s";
          max_backoff_duration = "300s";
          max_doublings = 4;
        };

        http_target = {
          http_method = "POST";
          uri = "\${data.google_cloud_run_v2_service.srv-internal.uri}${path}";

          oidc_token = {
            service_account_email = "\${data.google_service_account.services.email}";
            audience = "\${data.google_cloud_run_v2_service.srv-internal.uri}";
          };
        };
      }) {
        sync-portfolio-weekly = {
          path = "/leads/portfolio/schedule-syncs";
          hour = "0";
        };

        find-leads-weekly = {
          path = "/leads/schedule-find";
          hour = "1";
        };
      };
  };
}
